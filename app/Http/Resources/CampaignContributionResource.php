<?php

namespace App\Http\Resources;

use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Serialises a campaign obligation for admin list/show pages.
 *
 * @mixin CampaignObligation
 */
class CampaignContributionResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @param  LengthAwarePaginator<int, CampaignObligation>  $paginator
     * @return array{items: list<array<string, mixed>>, pagination: array{currentPage: int, lastPage: int, total: int, perPage: int}}
     */
    public static function page(LengthAwarePaginator $paginator): array
    {
        return [
            'items' => collect($paginator->items())
                ->map(fn (CampaignObligation $obligation): array => self::make($obligation)->resolve())
                ->values()
                ->all(),
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
        ];
    }

    /**
     * Detail payload for admin payment-verification / contribution show.
     *
     * @return array{
     *     id: string,
     *     status: string,
     *     amountCents: int,
     *     rejectionReason: string|null,
     *     verifiedAt: string|null,
     *     dueAt: string|null,
     *     paidLate: bool,
     *     campaign: array{id: string, title: string},
     *     member: array{id: string, fullName: string, membershipNumber: int|null, email: string|null},
     *     submission: array{id: string, paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null,
     *     note: string|null,
     *     receiptId: string|null,
     *     canRecordPayment: bool,
     *     reviews: list<array{action: string, role: string, name: string, at: string|null, reason: string|null}>
     * }
     */
    public function detail(): array
    {
        /** @var CampaignObligation $obligation */
        $obligation = $this->resource;
        $obligation->loadMissing(['campaign', 'memberProfile.user', 'receipt', 'submissions']);
        $submission = $obligation->latestActiveSubmission();

        return [
            'id' => (string) $obligation->id,
            'status' => $obligation->status->value,
            'amountCents' => $obligation->amount_due_cents,
            'rejectionReason' => $obligation->rejection_reason,
            'verifiedAt' => $obligation->verified_at?->toIso8601String(),
            'dueAt' => $obligation->campaign?->due_at?->toIso8601String(),
            'paidLate' => $submission?->paid_at !== null
                && $obligation->campaign?->due_at !== null
                && $submission->paid_at->toDateString() > $obligation->campaign->due_at->toDateString(),
            'campaign' => [
                'id' => (string) $obligation->campaign_id,
                'title' => $obligation->campaign?->title ?? 'Campaign',
            ],
            'member' => [
                'id' => (string) $obligation->member_profile_id,
                'fullName' => $obligation->memberProfile?->user?->name ?? 'Member',
                'membershipNumber' => $obligation->memberProfile?->membership_number,
                'email' => $obligation->memberProfile?->user?->email,
            ],
            'submission' => $this->mapSubmission($submission),
            'note' => $submission?->note,
            'receiptId' => $obligation->receipt?->id !== null
                ? (string) $obligation->receipt->id
                : null,
            'canRecordPayment' => in_array($obligation->status, CampaignObligation::owedStatuses(), true),
            'reviews' => $obligation->reviewHistory(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var CampaignObligation $obligation */
        $obligation = $this->resource;
        $obligation->loadMissing(['campaign', 'memberProfile.user', 'submissions', 'receipt']);
        $submission = $obligation->latestActiveSubmission();

        return [
            'id' => (string) $obligation->id,
            'campaignId' => (string) $obligation->campaign_id,
            'campaignTitle' => $obligation->campaign?->title ?? 'Campaign',
            'memberProfileId' => (string) $obligation->member_profile_id,
            'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
            'membershipNumber' => $obligation->memberProfile?->membership_number,
            'amountCents' => $obligation->amount_due_cents,
            'status' => $obligation->status->value,
            'paymentReference' => $submission?->reference,
            'submittedAt' => $submission?->submitted_at?->toIso8601String(),
            'verifiedAt' => $obligation->verified_at?->toIso8601String(),
            'dueAt' => $obligation->campaign?->due_at?->toIso8601String(),
            'receiptId' => $obligation->receipt?->id !== null
                ? (string) $obligation->receipt->id
                : null,
        ];
    }

    /**
     * @return array{id: string, paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null
     */
    private function mapSubmission(?CampaignObligationSubmission $submission): ?array
    {
        if ($submission === null) {
            return null;
        }

        return [
            'id' => (string) $submission->id,
            'paidAt' => $submission->paid_at?->toDateString(),
            'reference' => $submission->reference,
            'originalName' => $submission->original_name,
            'submittedAt' => $submission->submitted_at?->toIso8601String(),
        ];
    }
}
