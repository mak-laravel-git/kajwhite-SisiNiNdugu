<?php

use App\Enums\ClaimDocumentSourceEnum;
use App\Enums\ClaimStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\ClaimEvent;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\ClaimSubmissionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(ClaimDocument::DISK);

    $this->profile = MemberProfile::factory()->eligible()->create();
    $this->profile->user->assignRole(RoleEnum::USER->value);
    $this->member = $this->profile->user;
});

function claimEvidenceDocuments(array $overrides = []): array
{
    return array_merge([
        'death_certificate' => UploadedFile::fake()->create('death-certificate.pdf', 200, 'application/pdf'),
        'deceased_id' => UploadedFile::fake()->create('deceased-id.pdf', 200, 'application/pdf'),
        'relationship_proof' => UploadedFile::fake()->create('relationship.pdf', 200, 'application/pdf'),
    ], $overrides);
}

function claimPayload(array $overrides = []): array
{
    return array_merge([
        'deceasedName' => 'Amina Juma',
        'relationship' => 'mother',
        'dateOfDeath' => now()->subDays(3)->toDateString(),
        'description' => 'Passed away after a short illness.',
        'nextOfKinName' => 'Neema Juma',
        'nextOfKinContact' => '+255700111222',
        'documents' => claimEvidenceDocuments(),
        'zelleHolderName' => 'Neema Juma',
        'zelleContact' => 'neema@example.com',
        'zelleBankName' => 'Chase',
        'zelleRelationship' => 'Sister',
    ], $overrides);
}

test('an eligible member files a claim with private evidence', function () {
    $response = $this->actingAs($this->member)->post(route('member.claims.store'), claimPayload());

    $claim = Claim::firstOrFail();
    $response->assertRedirect(route('member.claims.show', $claim));

    expect($claim->reference)->toBe('SNN-CL-'.str_pad((string) $claim->id, 4, '0', STR_PAD_LEFT))
        ->and($claim->status)->toBe(ClaimStatusEnum::SUBMITTED)
        ->and($claim->member_profile_id)->toBe($this->profile->id)
        ->and($claim->next_of_kin_phone)->toBe('+255700111222')
        ->and($claim->documents)->toHaveCount(3)
        ->and($claim->events)->toHaveCount(1);

    Storage::disk(ClaimDocument::DISK)->assertExists($claim->documents->first()->path);
    expect($claim->documents->first()->path)->toStartWith("claims/{$claim->id}/")
        ->and($claim->documents->map(fn ($document) => $document->type->value)->sort()->values()->all())
        ->toBe(['death_certificate', 'deceased_id', 'relationship_proof'])
        ->and($claim->documents->every(fn ($document) => $document->source === ClaimDocumentSourceEnum::Initial))->toBeTrue()
        ->and($claim->documents->every(fn ($document) => $document->claim_event_id === null))->toBeTrue();
});

test('members who are not eligible cannot file', function (string $state) {
    $profile = MemberProfile::factory()->{$state}()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)->post(route('member.claims.store'), claimPayload())->assertSessionHasErrors('claim');

    expect(Claim::count())->toBe(0);
})->with(['probationary', 'overdue', 'removed']);

test('the create page always loads and explains why filing is blocked', function () {
    $profile = MemberProfile::factory()->probationary()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)->get(route('member.claims.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/claims/create')
            ->where('canSubmit', false)
            ->where('blockedReason', fn ($reason) => str_contains($reason, 'probationary')));
});

test('an eligible member can open the claim create page with canSubmit true', function () {
    $this->actingAs($this->member)->get(route('member.claims.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/claims/create')
            ->where('canSubmit', true)
            ->where('blockedReason', null));
});

test('a removed member cannot submit claims from the create page', function () {
    $profile = MemberProfile::factory()->removed()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)->get(route('member.claims.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canSubmit', false)
            ->where('blockedReason', fn ($reason) => is_string($reason) && $reason !== ''));
});

test('validation rejects bad input', function (array $overrides, string $field) {
    $this->actingAs($this->member)->post(route('member.claims.store'), claimPayload($overrides))->assertSessionHasErrors($field);

    expect(Claim::count())->toBe(0);
})->with([
    'future date' => [['dateOfDeath' => now()->addDay()->toDateString()], 'dateOfDeath'],
    'self is not allowed for a member' => [['relationship' => 'self'], 'relationship'],
    'unknown relationship' => [['relationship' => 'cousin'], 'relationship'],
    'no documents' => [['documents' => []], 'documents'],
    'missing death certificate' => [['documents' => claimEvidenceDocuments(['death_certificate' => null])], 'documents.death_certificate'],
    'bad file type' => [['documents' => claimEvidenceDocuments([
        'death_certificate' => UploadedFile::fake()->create('evidence.exe', 10),
    ])], 'documents.death_certificate'],
    'file over 5 MB' => [['documents' => claimEvidenceDocuments([
        'death_certificate' => UploadedFile::fake()->create('big.pdf', 5121, 'application/pdf'),
    ])], 'documents.death_certificate'],
    'missing description' => [['description' => ''], 'description'],
]);

test('a duplicate claim is refused unless the earlier one was rejected', function () {
    $this->actingAs($this->member)->post(route('member.claims.store'), claimPayload())->assertSessionHasNoErrors();
    $this->actingAs($this->member)->post(route('member.claims.store'), claimPayload(['deceasedName' => ' AMINA juma ']))
        ->assertSessionHasErrors('deceasedName');

    Claim::query()->update(['status' => ClaimStatusEnum::REJECTED]);

    $this->actingAs($this->member)->post(route('member.claims.store'), claimPayload())->assertSessionHasNoErrors();
    expect(Claim::count())->toBe(2);
});

test('the list and detail only show the member\'s own claims', function () {
    $mine = Claim::factory()->create(['member_profile_id' => $this->profile->id]);
    $other = Claim::factory()->create();

    $this->actingAs($this->member)->get(route('member.claims.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('claims', 1)
            ->where('claims.0.claimReference', $mine->reference));

    $this->actingAs($this->member)->get(route('member.claims.show', $mine))->assertOk();
    $this->actingAs($this->member)->get(route('member.claims.show', $other))->assertNotFound();
});

test('admin identities are hidden from the member timeline', function () {
    $claim = Claim::factory()->create(['member_profile_id' => $this->profile->id]);
    $admin = User::factory()->create();
    $claim->events()->create(['actor_id' => $admin->id, 'event' => 'Claim approved']);

    $this->actingAs($this->member)->get(route('member.claims.show', $claim))
        ->assertInertia(fn (Assert $page) => $page->where('claim.timeline.0.actor', 'SNN Admin'));
});

test('documents download only for the owner', function () {
    $claim = Claim::factory()->create(['member_profile_id' => $this->profile->id]);
    Storage::disk(ClaimDocument::DISK)->put('claims/x/file.pdf', 'pdf-bytes');
    $document = ClaimDocument::factory()->create(['claim_id' => $claim->id, 'path' => 'claims/x/file.pdf']);

    $this->actingAs($this->member)->get(route('member.claims.documents.show', [$claim, $document]))->assertOk()->assertDownload('death-certificate.pdf');

    $stranger = MemberProfile::factory()->eligible()->create();
    $stranger->user->assignRole(RoleEnum::USER->value);
    $this->actingAs($stranger->user)->get(route('member.claims.documents.show', [$claim, $document]))->assertNotFound();

    $otherClaim = Claim::factory()->create(['member_profile_id' => $this->profile->id]);
    $this->actingAs($this->member)->get(route('member.claims.documents.show', [$otherClaim, $document]))->assertNotFound();
});

test('a member answers an information request and the claim returns to review', function () {
    $claim = Claim::factory()->status(ClaimStatusEnum::ADDITIONAL_INFO_REQUIRED)->create(['member_profile_id' => $this->profile->id]);
    ClaimDocument::factory()->create([
        'claim_id' => $claim->id,
        'source' => ClaimDocumentSourceEnum::Initial,
        'uploaded_by' => $this->member->id,
    ]);

    $this->actingAs($this->member)->post(route('member.claims.information', $claim), [
        'note' => 'Attached the burial permit.',
        'documents' => [
            'relationship_proof' => UploadedFile::fake()->create('permit.pdf', 100, 'application/pdf'),
        ],
    ])->assertSessionHasNoErrors();

    $claim->refresh();
    $replyEvent = $claim->events()->where('event', ClaimEvent::EVENT_ADDITIONAL_INFORMATION)->latest('id')->first();
    $replyDoc = $claim->documents()->where('source', ClaimDocumentSourceEnum::InformationReply)->first();

    expect($claim->status)->toBe(ClaimStatusEnum::UNDER_REVIEW)
        ->and($claim->documents)->toHaveCount(2)
        ->and($replyEvent?->note)->toBe('Attached the burial permit.')
        ->and($replyDoc)->not->toBeNull()
        ->and($replyDoc->claim_event_id)->toBe($replyEvent->id)
        ->and($replyDoc->source)->toBe(ClaimDocumentSourceEnum::InformationReply);
});

test('admin claim show groups original and follow-up evidence batches', function () {
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $claim = Claim::factory()->status(ClaimStatusEnum::ADDITIONAL_INFO_REQUIRED)->create([
        'member_profile_id' => $this->profile->id,
    ]);
    ClaimDocument::factory()->create([
        'claim_id' => $claim->id,
        'source' => ClaimDocumentSourceEnum::Initial,
        'original_name' => 'death-certificate.pdf',
        'uploaded_by' => $this->member->id,
    ]);

    $this->actingAs($this->member)->post(route('member.claims.information', $claim), [
        'note' => 'Here is the clearer ID scan.',
        'documents' => [
            'deceased_id' => UploadedFile::fake()->create('id-scan.pdf', 100, 'application/pdf'),
        ],
    ])->assertSessionHasNoErrors();

    $this->actingAs($admin)
        ->get(route('admin.claims.show', $claim->fresh()))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/claims/show')
            ->has('claim.evidenceBatches', 2)
            ->where('claim.evidenceBatches.0.key', 'initial')
            ->where('claim.evidenceBatches.0.documents.0.name', 'death-certificate.pdf')
            ->where('claim.evidenceBatches.1.label', 'Additional information')
            ->where('claim.evidenceBatches.1.note', 'Here is the clearer ID scan.')
            ->where('claim.evidenceBatches.1.documents.0.name', 'id-scan.pdf')
            ->where('claim.evidenceBatches.1.documents.0.source', ClaimDocumentSourceEnum::InformationReply->value));
});

test('information cannot be added to a claim that did not ask for it', function () {
    $claim = Claim::factory()->create(['member_profile_id' => $this->profile->id]);

    $this->actingAs($this->member)->post(route('member.claims.information', $claim), ['note' => 'Hello'])->assertRedirect();

    expect($claim->refresh()->status)->toBe(ClaimStatusEnum::SUBMITTED)->and($claim->events)->toHaveCount(0);
});

test('admins cannot open the member claim pages', function () {
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);
    $claim = Claim::factory()->create();

    $this->actingAs($admin)->get(route('member.claims.index'))->assertForbidden();
    $this->actingAs($admin)->get(route('member.claims.show', $claim))->assertForbidden();
});

test('an eligible member with an overdue contribution cannot file a claim', function () {
    $profile = MemberProfile::factory()->eligible()->create();
    CampaignObligation::factory()->create([
        'member_profile_id' => $profile->id,
        'campaign_id' => Campaign::factory()->published()->create(['due_at' => now()->subDay()])->id,
    ]);

    expect(app(ClaimSubmissionService::class)->blockedReason($profile))->toContain('overdue');
});

test('the next of kin contact on a claim must be a phone number and is stored tidily', function () {
    $this->actingAs($this->member)
        ->post(route('member.claims.store'), claimPayload(['nextOfKinContact' => 'hello']))
        ->assertSessionHasErrors(['nextOfKinContact' => 'Enter a valid phone number, for example +1 202-555-1234.']);

    expect(Claim::count())->toBe(0);

    $this->actingAs($this->member)
        ->post(route('member.claims.store'), claimPayload(['nextOfKinContact' => '(240) 555-0100']))
        ->assertSessionHasNoErrors();

    expect(Claim::firstOrFail()->next_of_kin_phone)->toBe('+1 240-555-0100');
});
