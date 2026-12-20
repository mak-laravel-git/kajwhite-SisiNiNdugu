<?php

use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\ContactMessageReplyNotification;
use App\Notifications\TestEmailNotification;
use App\Services\CampaignContributionService;
use App\Services\SettingsService;
use App\Support\FallbackSmtpTransport;
use App\Support\MailConfigurator;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Mail\Transport\ArrayTransport;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
    $this->member = User::factory()->create();
    $this->member->assignRole(RoleEnum::USER->value);
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function smtpForm(array $overrides = []): array
{
    return [
        'host' => 'smtp.example.com',
        'port' => 465,
        'encryption' => 'ssl',
        'username' => 'mailer@example.com',
        'password' => 'smtp-secret',
        'from_address' => 'hello@example.com',
        'from_name' => 'SNN Team',
        'current_password' => 'password',
        ...$overrides,
    ];
}

test('members cannot change settings', function () {
    $this->actingAs($this->member)->put(route('admin.settings.general.update'), [])->assertForbidden();
    $this->actingAs($this->member)->put(route('admin.settings.payment.update'), [])->assertForbidden();
    $this->actingAs($this->member)->put(route('admin.settings.email.update'), smtpForm())->assertForbidden();
    $this->actingAs($this->member)->delete(route('admin.settings.email.destroy'))->assertForbidden();
    $this->actingAs($this->member)->post(route('admin.settings.email.test-send'))->assertForbidden();

    expect(Setting::query()->count())->toBe(0);
});

test('organization details are saved and shown to the public', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), [
            'name' => 'SNN Community',
            'email' => 'office@example.com',
            'phones' => ['+1 202-555-0100', ''],
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.settings.general'));

    auth()->logout();

    $this->get(route('public.contact'))->assertInertia(fn (Assert $page) => $page
        ->where('organization.name', 'SNN Community')
        ->where('organization.email', 'office@example.com')
        ->where('organization.phones', ['+1 202-555-0100']));

    expect(AdminActivity::query()->where('admin_id', $this->admin->id)->count())->toBe(1);

    $reply = (new ContactMessageReplyNotification('Asha', 'Hello', 'Hi'))->toMail($this->member);
    expect($reply->replyTo[0][0])->toBe('office@example.com');
});

test('organization details are validated', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), ['name' => '', 'email' => 'nope', 'phones' => ['call me']])
        ->assertSessionHasErrors(['name', 'email', 'phones.0']);
});

test('zelle details need the admin password', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.payment.update'), ['handle' => 'pay@example.com', 'current_password' => 'wrong'])
        ->assertSessionHasErrors('current_password');

    expect(Setting::query()->count())->toBe(0);
});

test('saved zelle details replace the server config', function () {
    config(['snn.zelle.recipient_name' => 'From Env', 'snn.zelle.handle' => 'env@example.com']);
    $instructions = app(CampaignContributionService::class);

    expect($instructions->paymentInstructions(null)['handle'])->toBe('env@example.com');

    $this->actingAs($this->admin)
        ->put(route('admin.settings.payment.update'), [
            'recipient_name' => 'SNN Treasury',
            'handle' => 'pay@example.com',
            'instructions' => 'Use your member number as the memo.',
            'current_password' => 'password',
        ])
        ->assertSessionHasNoErrors();

    expect($instructions->paymentInstructions(null))
        ->toMatchArray(['recipientName' => 'SNN Treasury', 'handle' => 'pay@example.com', 'pending' => false]);

    // Clearing the form means "not published yet", not "use the old .env value".
    $this->actingAs($this->admin)
        ->put(route('admin.settings.payment.update'), ['current_password' => 'password']);

    expect($instructions->paymentInstructions(null))->toMatchArray(['handle' => null, 'pending' => true]);
});

test('the smtp password is encrypted and never sent to the browser', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.email.update'), smtpForm())
        ->assertSessionHasNoErrors();

    expect(DB::table('settings')->where('key', 'smtp')->value('value'))->not->toContain('smtp-secret')
        ->and(app(SettingsService::class)->smtp()['password'])->toBe('smtp-secret');

    $response = $this->actingAs($this->admin)->get(route('admin.settings.email'));

    $response->assertInertia(fn (Assert $page) => $page
        ->where('settings.hasPassword', true)
        ->where('settings.custom', true)
        ->missing('settings.password'));
    expect($response->getContent())->not->toContain('smtp-secret');

    // A blank password keeps the saved one.
    $this->actingAs($this->admin)
        ->put(route('admin.settings.email.update'), smtpForm(['password' => '', 'host' => 'other.example.com']));

    expect(app(SettingsService::class)->smtp())
        ->toMatchArray(['host' => 'other.example.com', 'password' => 'smtp-secret']);
});

test('email settings cannot be changed without the admin password', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.email.update'), smtpForm(['current_password' => 'wrong']))
        ->assertSessionHasErrors('current_password');

    expect(Setting::query()->count())->toBe(0);
});

test('saved smtp settings are used for mail and can be reverted', function () {
    $default = config('mail.default');
    $this->actingAs($this->admin)->put(route('admin.settings.email.update'), smtpForm());

    app(MailConfigurator::class)->apply();

    expect(config('mail.default'))->toBe('smtp')
        ->and(config('mail.mailers.smtp.host'))->toBe('smtp.example.com')
        ->and(config('mail.mailers.smtp.scheme'))->toBe('smtps')
        ->and(config('mail.mailers.smtp.password'))->toBe('smtp-secret')
        ->and(config('mail.from.address'))->toBe('hello@example.com');

    $this->actingAs($this->admin)
        ->delete(route('admin.settings.email.destroy'), ['current_password' => 'password'])
        ->assertSessionHasNoErrors();

    app(MailConfigurator::class)->apply();

    expect(config('mail.default'))->toBe($default)
        ->and(Setting::query()->where('key', 'smtp')->exists())->toBeFalse();
});

/** The server's own (.env) mail settings for the fallback tests. */
function serverSmtp(): void
{
    config([
        'mail.default' => 'smtp',
        'mail.mailers.smtp.transport' => 'smtp',
        'mail.from' => ['address' => 'server@example.com', 'name' => 'Server'],
    ]);
}

test('mail goes out with the server settings when the saved smtp fails', function () {
    serverSmtp();
    $this->actingAs($this->admin)
        ->put(route('admin.settings.email.update'), smtpForm(['host' => '127.0.0.1', 'port' => 1]));

    app(MailConfigurator::class)->apply();
    // Stand in for the real server so nothing leaves the machine.
    config(['mail.mailers.server_default' => ['transport' => 'array']]);

    Mail::raw('Hello', fn ($message) => $message->to('asha@example.com')->subject('Fallback'));

    $sent = Mail::mailer('server_default')->getSymfonyTransport()->messages();

    expect($sent)->toHaveCount(1)
        ->and($sent->first()->getOriginalMessage()->getFrom()[0]->getAddress())->toBe('server@example.com')
        ->and($sent->first()->getOriginalMessage()->getTo()[0]->getAddress())->toBe('asha@example.com');
});

test('the server settings are not used while the saved smtp works', function () {
    $primary = new ArrayTransport;
    $fallback = new ArrayTransport;
    $email = (new Email)->from('hello@example.com')->to('asha@example.com')->text('Hi');

    (new FallbackSmtpTransport($primary, $fallback, new Address('server@example.com')))->send($email);

    expect($primary->messages())->toHaveCount(1)
        ->and($fallback->messages())->toHaveCount(0);
});

test('a test email does not fall back, so bad settings are reported', function () {
    serverSmtp();
    $this->actingAs($this->admin)
        ->put(route('admin.settings.email.update'), smtpForm(['host' => '127.0.0.1', 'port' => 1]));

    app(MailConfigurator::class)->apply(allowFallback: false);

    expect(config('mail.mailers.smtp.transport'))->toBe('smtp');
    Mail::raw('Hello', fn ($message) => $message->to('asha@example.com'));
})->throws(TransportException::class);

test('there is no fallback when the server mailer only logs', function () {
    config(['mail.default' => 'log']);
    $this->actingAs($this->admin)->put(route('admin.settings.email.update'), smtpForm());

    app(MailConfigurator::class)->apply();

    expect(config('mail.mailers.smtp.transport'))->toBe('smtp');
});

test('a test email goes to the signed in admin', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.settings.email.test-send'))
        ->assertRedirect(route('admin.settings.email'));

    Notification::assertSentTo($this->admin, TestEmailNotification::class);
});

test('rule pages show the configured values', function () {
    config(['snn.probation_days' => 45, 'snn.campaign_deadline_days' => 9]);

    $this->actingAs($this->admin)->get(route('admin.settings.membership'))
        ->assertInertia(fn (Assert $page) => $page->where('rules.probationDays', 45)->where('rules.annualFee', 10));
    $this->actingAs($this->admin)->get(route('admin.settings.campaigns'))
        ->assertInertia(fn (Assert $page) => $page->where('rules.deadlineDays', 9)->where('rules.administrativeFee', 1));
});

test('admin accounts lists only administrators', function () {
    $this->actingAs($this->admin)->get(route('admin.settings.accounts'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('admins', 1)
            ->where('admins.0.email', $this->admin->email));
});

function logoForm(array $overrides = []): array
{
    return [
        'name' => 'SNN Community',
        'email' => 'office@example.com',
        'phones' => ['+1 202-555-0100', ''],
        ...$overrides,
    ];
}

test('the bundled logo is used until an admin uploads one', function () {
    $this->get(route('public.contact'))->assertInertia(fn (Assert $page) => $page
        ->where('organization.logoUrl', '/images/logo/logo.png'));

    $this->get(route('public.site-logo'))->assertNotFound();
});

test('an admin can upload, replace and remove the site logo', function () {
    Storage::fake('local');

    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), logoForm(['logo' => UploadedFile::fake()->image('a.png')]))
        ->assertSessionHasNoErrors();

    $first = collect(Storage::disk('local')->allFiles('settings/logo'))->first();
    expect($first)->not->toBeNull();

    auth()->logout();
    $this->get(route('public.contact'))->assertInertia(fn (Assert $page) => $page
        ->where('organization.logoUrl', fn (string $url) => str_starts_with($url, '/site-logo?v=')));
    $this->get(route('public.site-logo'))->assertOk();

    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), logoForm(['logo' => UploadedFile::fake()->image('b.jpg')]));
    $files = Storage::disk('local')->allFiles('settings/logo');
    expect($files)->toHaveCount(1)->and($files[0])->not->toBe($first);

    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), logoForm(['removeLogo' => true]));
    expect(Storage::disk('local')->allFiles('settings/logo'))->toBe([])
        ->and(app(SettingsService::class)->logoUrl())->toBe('/images/logo/logo.png');
});

test('saving other organization details keeps the logo', function () {
    Storage::fake('local');

    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), logoForm(['logo' => UploadedFile::fake()->image('a.png')]));
    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), logoForm(['name' => 'Renamed']));

    expect(Storage::disk('local')->allFiles('settings/logo'))->toHaveCount(1)
        ->and(app(SettingsService::class)->organization()['name'])->toBe('Renamed')
        ->and(app(SettingsService::class)->hasCustomLogo())->toBeTrue();
});

test('the logo must be a small PNG, JPG or WEBP image', function () {
    Storage::fake('local');

    foreach ([
        UploadedFile::fake()->create('x.pdf', 10, 'application/pdf'),
        UploadedFile::fake()->create('x.svg', 10, 'image/svg+xml'),
        UploadedFile::fake()->image('big.png')->size(3000),
    ] as $file) {
        $this->actingAs($this->admin)
            ->put(route('admin.settings.general.update'), logoForm(['logo' => $file]))
            ->assertSessionHasErrors('logo');
    }

    expect(Storage::disk('local')->allFiles('settings/logo'))->toBe([]);
});

test('a member cannot change the logo', function () {
    Storage::fake('local');

    $this->actingAs($this->member)
        ->put(route('admin.settings.general.update'), logoForm(['logo' => UploadedFile::fake()->image('a.png')]))
        ->assertForbidden();

    expect(Storage::disk('local')->allFiles('settings/logo'))->toBe([]);
});

test('the page head uses the SNN logo as the tab icon and never the Laravel favicon.svg', function () {
    $html = $this->get(route('public.contact'))->assertOk()->getContent();

    expect($html)->toContain('<link rel="icon" href="/images/logo/logo.png">')
        ->toContain('href="/favicon.ico"')
        ->not->toContain('favicon.svg')
        ->and(file_exists(public_path('favicon.svg')))->toBeFalse();
});

test('the tab icon follows an uploaded logo', function () {
    Storage::fake('local');
    $this->actingAs($this->admin)
        ->put(route('admin.settings.general.update'), logoForm(['logo' => UploadedFile::fake()->image('a.png')]));
    auth()->logout();

    expect($this->get(route('public.contact'))->getContent())->toMatch('#<link rel="icon" href="/site-logo\?v=#');
});
