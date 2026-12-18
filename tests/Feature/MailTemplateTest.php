<?php

use App\Models\User;
use App\Notifications\ComposedEmailNotification;
use App\Notifications\ContactMessageReplyNotification;
use App\Notifications\TestEmailNotification;
use App\Services\SettingsService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

function renderedMail($notification, ?User $user = null): string
{
    return (string) $notification->toMail($user ?? User::factory()->make(['name' => 'Asha Member']))->render();
}

test('emails use the site name, logo and brand colours instead of Laravel defaults', function () {
    $html = renderedMail(new TestEmailNotification);

    expect($html)
        ->toContain(config('snn.organization_name'))
        ->toContain(url('/images/logo/logo.png'))
        ->toContain('#173f3b')
        ->not->toContain('Laravel');
});

test('emails follow the organization name and uploaded logo', function () {
    Storage::fake('local');
    $admin = User::factory()->create();

    app(SettingsService::class)->updateOrganization([
        'name' => 'Renamed Community', 'email' => 'help@example.test', 'phones' => ['555-0100'],
    ], $admin, UploadedFile::fake()->image('logo.png'));

    $html = renderedMail(new TestEmailNotification);

    expect($html)
        ->toContain('Renamed Community')
        ->toContain(url('/site-logo'))
        ->toContain('help@example.test')
        ->toContain('555-0100');
});

test('composed emails keep line breaks and greet the member', function () {
    $html = renderedMail(new ComposedEmailNotification('Hi', "First line\nSecond line"));

    expect($html)->toContain('Hello Asha Member,')->toContain('First line')->toContain('Second line');
});

test('text typed by strangers is shown literally and never becomes markup or links', function () {
    $body = '<script>alert(1)</script> [click](http://evil.test) www.evil.test **bold**';
    $html = renderedMail(new ContactMessageReplyNotification('<b>Mallory</b>', 'Subject', $body));

    expect($html)
        ->not->toContain('<script')
        ->not->toContain('href="http://evil.test')
        ->not->toContain('href="http://www.evil.test')
        ->not->toContain('<strong>bold')
        ->not->toContain('<b>Mallory')
        ->toContain('evil.test');
});
