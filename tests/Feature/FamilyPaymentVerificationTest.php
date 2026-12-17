<?php

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignObligationStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationReview;
use App\Models\CampaignObligationSubmission;
use App\Models\Claim;
use App\Models\MemberProfile;
use App\Models\Receipt;
use App\Models\User;
use App\Notifications\FamilyPaymentSubmittedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(CampaignObligationSubmission::DISK);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function familyMember(): MemberProfile
{
    $profile = MemberProfile::factory()->eligible()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    return $profile;
}

/** A payment submitted to a claimant's campaign, not yet reviewed. */
function familyPayment(CampaignCollectionMethodEnum $method = CampaignCollectionMethodEnum::DirectFamily): array
{
    $claim = Claim::factory()->create(['member_profile_id' => familyMember()->id]);
    $campaign = Campaign::factory()->published()->create(['claim_id' => $claim->id, 'collection_method' => $method]);
    $payer = familyMember();
    $obligation = CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $payer->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    test()->actingAs($payer->user)->post(route('member.contributions.submit', $obligation), [
        'reference' => 'ZL-1',
        'paidAt' => now()->toDateString(),
        'proof' => UploadedFile::fake()->create('proof.pdf', 10, 'application/pdf'),
    ])->assertSessionHasNoErrors();

    return [$claim, $obligation->refresh(), $payer->user, $claim->memberProfile->user];
}

test('the claimant is told about a payment and can verify it, and who did is saved', function () {
    [$claim, $obligation, $payer, $claimant] = familyPayment();
    $submission = $obligation->latestActiveSubmission();

    Notification::assertSentTo($claimant, FamilyPaymentSubmittedNotification::class);

    $this->actingAs($claimant)->get(route('member.claims.show', $claim))
        ->assertInertia(fn (Assert $page) => $page->has('familyPayments', 1));
    $this->actingAs($claimant)->get(route('member.claims.payments.show', [$claim, $obligation]))
        ->assertInertia(fn (Assert $page) => $page->where('payment.memberName', $payer->name));
    $this->actingAs($claimant)->get(route('member.claims.payments.proof', [$claim, $obligation, $submission]))
        ->assertOk();

    $this->actingAs($claimant)->post(route('member.claims.payments.verify', [$claim, $obligation]), [
        'submissionId' => $submission->id,
    ]);

    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Paid)
        ->and($obligation->verified_by)->toBe($claimant->id)
        ->and(Receipt::sole()->verified_by)->toBe($claimant->id)
        ->and(CampaignObligationReview::sole()->reviewer_role)->toBe(CampaignObligationReview::ROLE_FAMILY)
        ->and(DB::table('admin_activities')->where('admin_id', $claimant->id)->exists())->toBeFalse();

    $this->actingAs($this->admin)->get(route('admin.payment-verification.show', $obligation))
        ->assertInertia(fn (Assert $page) => $page
            ->where('contribution.reviews.0.name', $claimant->name)
            ->where('contribution.reviews.0.role', 'family'));
    $this->actingAs($payer)->get(route('member.contributions.show', $obligation))
        ->assertInertia(fn (Assert $page) => $page->where('contribution.reviewedBy', "Verified by {$claimant->name} (family)"));
    $this->actingAs($payer)->get(route('member.receipts.show', Receipt::sole()))
        ->assertInertia(fn (Assert $page) => $page->where('receipt.verifiedByName', "{$claimant->name} (family)"));
});

test('a rejection stays on record after the member submits again and an admin verifies', function () {
    [$claim, $obligation, $payer, $claimant] = familyPayment();

    $this->actingAs($claimant)->post(route('member.claims.payments.reject', [$claim, $obligation]), [
        'submissionId' => $obligation->latestActiveSubmission()->id,
    ])->assertSessionHasErrors('reason');

    $this->actingAs($claimant)->post(route('member.claims.payments.reject', [$claim, $obligation]), [
        'submissionId' => $obligation->latestActiveSubmission()->id,
        'reason' => 'Money has not arrived.',
    ]);
    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Rejected);

    $this->actingAs($payer)->post(route('member.contributions.submit', $obligation), [
        'reference' => 'ZL-2',
        'paidAt' => now()->toDateString(),
        'proof' => UploadedFile::fake()->create('proof2.pdf', 10, 'application/pdf'),
    ]);
    $this->actingAs($this->admin)->post(route('admin.payment-verification.verify', $obligation));

    expect($obligation->reviews()->orderBy('id')->get()->map(fn ($review) => "{$review->reviewer_role} {$review->action}")->all())
        ->toBe(['family rejected', 'admin verified']);

    // The claimant is not told which admin acted.
    $this->actingAs($claimant)->get(route('member.claims.payments.show', [$claim, $obligation]))
        ->assertInertia(fn (Assert $page) => $page->where('payment.reviews.1.name', 'SNN Admin'));
});

test('a submission the claimant has not seen is not verified', function () {
    [$claim, $obligation, , $claimant] = familyPayment();

    $this->actingAs($claimant)->post(route('member.claims.payments.verify', [$claim, $obligation]), [
        'submissionId' => $obligation->latestActiveSubmission()->id + 100,
    ]);

    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Submitted)
        ->and(CampaignObligationReview::count())->toBe(0);
});

test('only the claimant of a direct to family campaign may review', function (string $case) {
    [$claim, $obligation, $payer, $claimant] = familyPayment(
        $case === 'snn collects' ? CampaignCollectionMethodEnum::Snn : CampaignCollectionMethodEnum::DirectFamily,
    );
    $user = match ($case) {
        'another member' => familyMember()->user,
        'the payer' => $payer,
        default => $claimant,
    };

    if ($case === 'own payment') {
        $obligation->update(['member_profile_id' => $claim->member_profile_id]);
    }

    $submission = $obligation->latestActiveSubmission();

    $this->actingAs($user)->get(route('member.claims.payments.show', [$claim, $obligation]))->assertNotFound();
    $this->actingAs($user)->get(route('member.claims.payments.proof', [$claim, $obligation, $submission]))->assertNotFound();
    $this->actingAs($user)->post(route('member.claims.payments.verify', [$claim, $obligation]), ['submissionId' => $submission->id])->assertNotFound();
    $this->actingAs($user)->post(route('member.claims.payments.reject', [$claim, $obligation]), ['submissionId' => $submission->id, 'reason' => 'x'])->assertNotFound();

    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Submitted);
})->with(['another member', 'the payer', 'own payment', 'snn collects']);
