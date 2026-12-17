<?php

namespace App\Services;

use App\Models\CampaignObligation;
use App\Models\CampaignObligationReview;
use App\Models\JoiningFeeObligation;
use App\Models\Receipt;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ReceiptService
{
    public function createForCampaignObligation(CampaignObligation $obligation, User $admin): Receipt
    {
        $obligation->loadMissing(['campaign', 'memberProfile', 'submissions']);
        $submission = $obligation->latestActiveSubmission();

        return $this->create([
            'member_profile_id' => $obligation->member_profile_id,
            'campaign_obligation_id' => $obligation->id,
            'joining_fee_obligation_id' => null,
            'campaign_id' => $obligation->campaign_id,
            'label' => $obligation->campaign?->title ?? 'Campaign contribution',
            'amount_cents' => $obligation->amount_due_cents,
            'zelle_reference' => $submission?->reference,
            'paid_at' => $submission?->paid_at?->toDateString(),
            'verified_at' => now(),
            'verified_by' => $admin->id,
        ]);
    }

    public function createForJoiningFee(JoiningFeeObligation $obligation, User $admin): Receipt
    {
        $obligation->loadMissing(['memberProfile', 'submissions']);
        $submission = $obligation->latestActiveSubmission();

        return $this->create([
            'member_profile_id' => $obligation->member_profile_id,
            'campaign_obligation_id' => null,
            'joining_fee_obligation_id' => $obligation->id,
            'campaign_id' => null,
            'label' => $obligation->label(),
            'amount_cents' => $obligation->amount_cents,
            'zelle_reference' => $submission?->reference,
            'paid_at' => $submission?->paid_at?->toDateString(),
            'verified_at' => now(),
            'verified_by' => $admin->id,
        ]);
    }

    /**
     * @param  array{
     *     member_profile_id: int,
     *     campaign_obligation_id: int|null,
     *     joining_fee_obligation_id: int|null,
     *     campaign_id: int|null,
     *     label: string,
     *     amount_cents: int,
     *     zelle_reference: string|null,
     *     paid_at: string|null,
     *     verified_at: mixed,
     *     verified_by: int
     * }  $attributes
     */
    private function create(array $attributes): Receipt
    {
        return DB::transaction(function () use ($attributes): Receipt {
            $attributes['receipt_number'] = $this->nextReceiptNumber();

            return Receipt::query()->create($attributes);
        });
    }

    private function nextReceiptNumber(): string
    {
        $latest = Receipt::query()
            ->lockForUpdate()
            ->orderByDesc('id')
            ->value('receipt_number');

        $sequence = 1;

        if (is_string($latest) && preg_match('/(\d+)$/', $latest, $matches) === 1) {
            $sequence = ((int) $matches[1]) + 1;
        }

        return 'R-'.str_pad((string) $sequence, 6, '0', STR_PAD_LEFT);
    }

    private function verifiedByName(Receipt $receipt): ?string
    {
        $name = $receipt->verifier?->name;
        $byFamily = $name !== null && $receipt->campaign_obligation_id !== null
            && CampaignObligationReview::query()
                ->where('campaign_obligation_id', $receipt->campaign_obligation_id)
                ->where('reviewer_role', CampaignObligationReview::ROLE_FAMILY)
                ->where('action', CampaignObligationReview::ACTION_VERIFIED)
                ->exists();

        return $byFamily ? "{$name} (family)" : $name;
    }

    /**
     * @return array{
     *     id: string,
     *     receiptNumber: string,
     *     label: string,
     *     type: string,
     *     amountCents: int,
     *     zelleReference: string|null,
     *     paidAt: string|null,
     *     verifiedAt: string|null,
     *     createdAt: string|null,
     *     memberName: string,
     *     memberEmail: string|null,
     *     membershipNumber: int|null,
     *     campaignId: string|null,
     *     campaignTitle: string|null,
     *     deceasedName: string|null,
     *     verifiedByName: string|null
     * }
     */
    public function toArray(Receipt $receipt): array
    {
        $receipt->loadMissing(['memberProfile.user', 'campaign', 'verifier']);

        $isJoiningFee = $receipt->joining_fee_obligation_id !== null;

        return [
            'id' => (string) $receipt->id,
            'receiptNumber' => $receipt->receipt_number,
            'label' => $receipt->label,
            'type' => $isJoiningFee ? 'joining_fee' : 'campaign_contribution',
            'amountCents' => $receipt->amount_cents,
            'zelleReference' => $receipt->zelle_reference,
            'paidAt' => $receipt->paid_at?->toDateString(),
            'verifiedAt' => $receipt->verified_at?->toIso8601String(),
            'createdAt' => $receipt->created_at?->toIso8601String(),
            'memberName' => $receipt->memberProfile?->user?->name ?? '',
            'memberEmail' => $receipt->memberProfile?->user?->email,
            'membershipNumber' => $receipt->memberProfile?->membership_number,
            'campaignId' => $receipt->campaign_id !== null ? (string) $receipt->campaign_id : null,
            'campaignTitle' => $receipt->campaign?->title,
            'deceasedName' => $receipt->campaign?->deceased_name,
            'verifiedByName' => $this->verifiedByName($receipt),
        ];
    }
}
