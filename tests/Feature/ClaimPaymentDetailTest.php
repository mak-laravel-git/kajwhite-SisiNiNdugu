<?php

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\ClaimStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\ClaimPaymentDetail;
use App\Models\MemberProfile;
use App\Models\Setting;
use App\Models\User;
use App\Services\SettingsService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(ClaimPaymentDetail::DISK);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function zelleMember(): MemberProfile
{
    $profile = MemberProfile::factory()->eligible()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    return $profile;
}

function zellePayload(array $overrides = []): array
{
    return array_merge([
        'zelleHolderName' => 'Neema Juma',
        'zelleContact' => 'neema.family@example.com',
        'zelleBankName' => 'Chase',
        'zelleRelationship' => 'Sister',
        'zelleNote' => 'Include the claim reference.',
    ], $overrides);
}

/** A published direct-to-family campaign with one payer who has not paid. */
function zelleCampaign(array $campaign = [], bool $verified = true): array
{
    $factory = ClaimPaymentDetail::factory();
    $detail = ($verified ? $factory->verified() : $factory)->create(['zelle_contact' => 'neema.family@example.com']);
    $record = Campaign::factory()->published()->create(['claim_id' => $detail->claim_id, ...$campaign]);
    $payer = zelleMember();
    $obligation = CampaignObligation::factory()->create([
        'campaign_id' => $record->id,
        'member_profile_id' => $payer->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    return [$obligation, $payer->user, $detail, $record];
}

test('a member must give zelle details with a claim, and they are stored encrypted', function () {
    $profile = zelleMember();
    $claim = [
        'deceasedName' => 'Amina Juma',
        'relationship' => 'mother',
        'dateOfDeath' => now()->subDays(3)->toDateString(),
        'description' => 'Passed away.',
        'nextOfKinName' => 'Neema Juma',
        'nextOfKinContact' => '+12025550100',
        'documents' => [
            'death_certificate' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf'),
            'deceased_id' => UploadedFile::fake()->create('b.pdf', 10, 'application/pdf'),
            'relationship_proof' => UploadedFile::fake()->create('c.pdf', 10, 'application/pdf'),
        ],
    ];

    $this->actingAs($profile->user)->post(route('member.claims.store'), $claim)
        ->assertSessionHasErrors(['zelleHolderName', 'zelleContact', 'zelleBankName', 'zelleRelationship']);

    $this->actingAs($profile->user)->post(route('member.claims.store'), [
        ...$claim,
        ...zellePayload(['zelleQr' => UploadedFile::fake()->create('qr.png', 20, 'image/png')]),
    ])->assertSessionHasNoErrors();

    $detail = ClaimPaymentDetail::sole();
    expect($detail->zelle_contact)->toBe('neema.family@example.com')
        ->and($detail->isVerified())->toBeFalse()
        ->and(DB::table('claim_payment_details')->value('zelle_contact'))->not->toContain('neema')
        ->and(DB::table('claim_payment_details')->value('account_holder_name'))->not->toContain('Neema');
    Storage::disk(ClaimPaymentDetail::DISK)->assertExists($detail->qr_path);
});

test('the zelle contact must be an email or a US phone number', function (string $value, bool $valid) {
    $claim = Claim::factory()->create(['member_profile_id' => zelleMember()->id]);

    $response = $this->actingAs($claim->memberProfile->user)
        ->put(route('member.claims.payment-details.update', $claim), zellePayload(['zelleContact' => $value]));

    $valid ? $response->assertSessionHasNoErrors() : $response->assertSessionHasErrors('zelleContact');
})->with([
    'email' => ['kin@example.com', true],
    'phone' => ['(202) 555-0100', true],
    'phone with country code' => ['+1 202 555 0100', true],
    'too short' => ['12345', false],
    'account number' => ['000123456789012', false],
    'words' => ['my zelle', false],
]);

test('an admin may skip zelle details but not half fill them', function () {
    $profile = zelleMember();
    $profile->update(['membership_number' => 501]);
    $claim = [
        'memberId' => $profile->id,
        'deceasedName' => 'Someone',
        'relationship' => 'mother',
        'dateOfDeath' => now()->subDay()->toDateString(),
        'description' => 'x',
        'nextOfKinName' => 'Kin',
        'nextOfKinContact' => '+12025550100',
    ];

    $this->actingAs($this->admin)->post(route('admin.claims.store'), [...$claim, 'zelleBankName' => 'Chase'])
        ->assertSessionHasErrors(['zelleHolderName', 'zelleContact']);
    $this->actingAs($this->admin)->post(route('admin.claims.store'), $claim)->assertSessionHasNoErrors();

    expect(ClaimPaymentDetail::count())->toBe(0);
});

test('only the claimant and admins can open a claim\'s zelle details', function () {
    $claim = Claim::factory()->create(['member_profile_id' => zelleMember()->id]);
    Storage::disk(ClaimPaymentDetail::DISK)->put('claims/qr.png', 'image');
    ClaimPaymentDetail::factory()->create(['claim_id' => $claim->id, 'zelle_contact' => 'kin@example.com', 'qr_path' => 'claims/qr.png']);
    $stranger = zelleMember()->user;

    $this->actingAs($claim->memberProfile->user)->get(route('member.claims.show', $claim))
        ->assertInertia(fn (Assert $page) => $page->where('paymentDetail.zelleContact', 'kin@example.com'));
    $this->actingAs($claim->memberProfile->user)->get(route('member.claims.payment-details.qr', $claim))->assertOk();
    $this->actingAs($this->admin)->get(route('admin.claims.show', $claim))
        ->assertInertia(fn (Assert $page) => $page->where('paymentDetail.zelleContact', 'kin@example.com'));
    $this->actingAs($this->admin)->get(route('admin.claims.payment-details.qr', $claim))->assertOk();

    $this->actingAs($stranger)->get(route('member.claims.show', $claim))->assertNotFound();
    $this->actingAs($stranger)->get(route('member.claims.payment-details.qr', $claim))->assertNotFound();
    $this->actingAs($stranger)->put(route('member.claims.payment-details.update', $claim), zellePayload())->assertNotFound();
    $this->actingAs($stranger)->get(route('admin.claims.payment-details.qr', $claim))->assertForbidden();
});

test('verifying locks the details for the claimant, and an admin change must be verified again', function () {
    $claim = Claim::factory()->create(['member_profile_id' => zelleMember()->id]);
    $detail = ClaimPaymentDetail::factory()->create(['claim_id' => $claim->id]);
    $owner = $claim->memberProfile->user;

    $this->actingAs($this->admin)->post(route('admin.claims.payment-details.verify', $claim), ['fingerprint' => 'stale']);
    expect($detail->refresh()->isVerified())->toBeFalse();

    $this->actingAs($this->admin)->post(route('admin.claims.payment-details.verify', $claim), ['fingerprint' => $detail->fingerprint()]);
    expect($detail->refresh()->isVerified())->toBeTrue()
        ->and($detail->verified_by)->toBe($this->admin->id);

    $this->actingAs($owner)->put(route('member.claims.payment-details.update', $claim), zellePayload());
    expect($detail->refresh()->zelle_contact)->not->toBe('neema.family@example.com');

    $this->actingAs($this->admin)->put(route('admin.claims.payment-details.update', $claim), zellePayload())
        ->assertSessionHasNoErrors();
    expect($detail->refresh()->zelle_contact)->toBe('neema.family@example.com')
        ->and($detail->isVerified())->toBeFalse()
        ->and(DB::table('admin_activities')->pluck('target')->implode(' '))->not->toContain('neema');
});

test('a member who still owes sees the family zelle details, never SNN\'s', function () {
    config(['snn.zelle.recipient_name' => 'SNN Treasury', 'snn.zelle.handle' => 'snn@example.com']);
    [$obligation, $payer] = zelleCampaign();

    $this->actingAs($payer)->get(route('member.contributions.show', $obligation))
        ->assertInertia(fn (Assert $page) => $page
            ->where('contribution.payment.handle', 'neema.family@example.com')
            ->where('contribution.payment.pending', false))
        ->assertDontSee('snn@example.com');
});

test('payers lose access to the family details when the conditions are not met', function (string $case) {
    [$obligation, $payer, $detail, $campaign] = zelleCampaign(verified: $case !== 'unverified');
    Storage::disk(ClaimPaymentDetail::DISK)->put('claims/qr.png', 'image');
    $detail->update(['qr_path' => 'claims/qr.png']);
    $campaign->update(['authorized_destination' => 'Family account at Chase']);

    match ($case) {
        'paid' => $obligation->update(['status' => CampaignObligationStatusEnum::Paid]),
        'closed' => $campaign->update(['status' => CampaignStatusEnum::Closed]),
        'snn collects' => $campaign->update(['collection_method' => CampaignCollectionMethodEnum::Snn]),
        default => null,
    };

    $this->actingAs($payer)->get(route('member.contributions.show', $obligation))
        ->assertOk()
        ->assertDontSee('neema.family@example.com')
        ->assertInertia(fn (Assert $page) => $page->where('contribution.payment.qrUrl', null));
    $this->actingAs($payer)->get(route('member.contributions.zelle-qr', $obligation))->assertNotFound();
})->with(['unverified', 'paid', 'closed', 'snn collects']);

test('the qr code is only served to the obligation\'s own member', function () {
    [$obligation, $payer, $detail] = zelleCampaign();
    Storage::disk(ClaimPaymentDetail::DISK)->put('claims/qr.png', 'image');
    $detail->update(['qr_path' => 'claims/qr.png']);

    $this->actingAs($payer)->get(route('member.contributions.zelle-qr', $obligation))->assertOk();
    $this->actingAs(zelleMember()->user)->get(route('member.contributions.zelle-qr', $obligation))->assertForbidden();
});

test('campaign pages never carry the zelle details', function () {
    [, $payer, , $campaign] = zelleCampaign();

    $this->actingAs($payer)->get(route('member.campaigns.show', $campaign))
        ->assertOk()->assertDontSee('neema.family@example.com');
    $this->actingAs($this->admin)->get(route('admin.campaigns.show', $campaign))
        ->assertDontSee('neema.family@example.com')
        ->assertInertia(fn (Assert $page) => $page->where('zelleStatus', 'verified'));
});

test('admin sets up SNN\'s account with a QR code, replaces and removes it', function () {
    $save = fn (array $data) => $this->actingAs($this->admin)->put(route('admin.settings.payment.update'), [
        'recipient_name' => 'SNN Treasury',
        'handle' => 'snn@example.com',
        'bank_name' => 'Wells Fargo',
        'current_password' => 'password',
        ...$data,
    ])->assertSessionHasNoErrors();
    $path = fn (): ?string => app(SettingsService::class)->zelle()['qrPath'];

    $save(['qr' => UploadedFile::fake()->create('qr.png', 20, 'image/png')]);
    $first = $path();
    Storage::disk('local')->assertExists($first);
    $this->actingAs($this->admin)->get(route('admin.settings.payment.qr'))->assertOk();

    $save([]);
    expect($path())->toBe($first);

    $save(['qr' => UploadedFile::fake()->create('new.png', 20, 'image/png')]);
    $second = $path();
    Storage::disk('local')->assertMissing($first);

    $save(['remove_qr' => true]);
    expect($path())->toBeNull();
    Storage::disk('local')->assertMissing($second);
});

test('an SNN collected campaign shows SNN\'s account, not the family\'s', function () {
    Storage::disk('local')->put('settings/zelle/qr.png', 'image');
    Setting::query()->create(['key' => 'zelle', 'value' => [
        'recipientName' => 'SNN Treasury', 'handle' => 'snn@example.com',
        'bankName' => 'Wells Fargo', 'qrPath' => 'settings/zelle/qr.png',
    ]]);
    [$obligation, $payer] = zelleCampaign(['collection_method' => CampaignCollectionMethodEnum::Snn]);

    $this->actingAs($payer)->get(route('member.contributions.show', $obligation))
        ->assertDontSee('neema.family@example.com')
        ->assertInertia(fn (Assert $page) => $page
            ->where('contribution.payment.handle', 'snn@example.com')
            ->where('contribution.payment.bankName', 'Wells Fargo')
            ->where('contribution.payment.qrUrl', fn (string $url) => str_contains($url, 'snn-qr')));
    $this->actingAs($payer)->get(route('member.payments.snn-qr'))->assertOk();

    auth()->logout();
    $this->get(route('member.payments.snn-qr'))->assertRedirect(route('login'));
});

test('the create campaign page shows both accounts to the admin', function () {
    config(['snn.zelle.recipient_name' => 'SNN Treasury', 'snn.zelle.handle' => 'snn@example.com']);
    $claim = Claim::factory()->create(['member_profile_id' => zelleMember()->id, 'status' => ClaimStatusEnum::APPROVED]);
    ClaimPaymentDetail::factory()->create(['claim_id' => $claim->id, 'zelle_contact' => 'kin@example.com']);

    $this->actingAs($this->admin)->get(route('admin.campaigns.create', ['claim' => $claim->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('accounts.snn.handle', 'snn@example.com')
            ->where('accounts.family.handle', 'kin@example.com')
            ->where('claim.zelleStatus', 'unverified'));
});
