<?php

namespace App\Services;

use App\Enums\CampaignCollectionMethodEnum;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationReview;
use App\Models\Claim;
use App\Models\User;

/**
 * Which contribution payments a member may review: those made straight to
 * their own family, never their own payment.
 */
class FamilyPaymentService
{
    /**
     * Anything else is reported as not found.
     */
    public function authorize(User $user, Claim $claim, CampaignObligation $obligation): void
    {
        abort_unless($this->isReviewer($user, $claim), 404);
        abort_unless(
            $obligation->campaign?->claim_id === $claim->id
            && $obligation->campaign->collection_method === CampaignCollectionMethodEnum::DirectFamily
            && $obligation->member_profile_id !== $claim->member_profile_id,
            404,
        );
    }

    public function isReviewer(User $user, Claim $claim): bool
    {
        return $user->memberProfile !== null && $claim->member_profile_id === $user->memberProfile->id;
    }

    /**
     * Payments members have sent for this claim's campaign.
     *
     * @return list<array<string, mixed>>
     */
    public function listFor(Claim $claim): array
    {
        $campaign = $claim->campaign;

        if ($campaign === null || $campaign->collection_method !== CampaignCollectionMethodEnum::DirectFamily) {
            return [];
        }

        return $campaign->obligations()
            ->where('member_profile_id', '!=', $claim->member_profile_id)
            ->whereHas('submissions')
            ->with(['memberProfile.user', 'reviews.reviewer', 'verifier', 'campaign'])
            ->latest('updated_at')
            ->get()
            ->map(fn (CampaignObligation $obligation): array => $this->present($claim, $obligation))
            ->values()
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    public function present(Claim $claim, CampaignObligation $obligation): array
    {
        $obligation->loadMissing(['memberProfile.user', 'campaign']);
        $submission = $obligation->latestActiveSubmission();

        return [
            'id' => (string) $obligation->id,
            'claimId' => (string) $claim->id,
            'campaignTitle' => $obligation->campaign?->title ?? 'Campaign',
            'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
            'amountCents' => $obligation->amount_due_cents,
            'status' => $obligation->status->value,
            'rejectionReason' => $obligation->rejection_reason,
            'submission' => $submission === null ? null : [
                'id' => (string) $submission->id,
                'paidAt' => $submission->paid_at?->toDateString(),
                'reference' => $submission->reference,
                'originalName' => $submission->original_name,
                'hasProof' => filled($submission->proof_path),
                'submittedAt' => $submission->submitted_at?->toIso8601String(),
            ],
            'reviews' => array_map(
                // The member is not told which admin acted.
                fn (array $review): array => $review['role'] === CampaignObligationReview::ROLE_ADMIN
                    ? [...$review, 'name' => 'SNN Admin']
                    : $review,
                $obligation->reviewHistory(),
            ),
        ];
    }
}
