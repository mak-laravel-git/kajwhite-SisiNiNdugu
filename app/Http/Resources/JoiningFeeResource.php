<?php

namespace App\Http\Resources;

use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Serialises a joining fee obligation for admin list/show pages.
 *
 * @mixin JoiningFeeObligation
 */
class JoiningFeeResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @param  LengthAwarePaginator<int, JoiningFeeObligation>  $paginator
     * @return array{items: list<array<string, mixed>>, pagination: array{currentPage: int, lastPage: int, total: int, perPage: int}}
     */
    public static function page(LengthAwarePaginator $paginator): array
    {
        return [
            'items' => collect($paginator->items())
                ->map(fn (JoiningFeeObligation $obligation): array => self::make($obligation)->resolve())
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
     * Detail payload for the admin joining-fee show page.
     *
     * @return array{
     *     id: string,
     *     status: string,
     *     label: string,
     *     dueDate: string|null,
     *     amountCents: int,
     *     rejectionReason: string|null,
     *     verifiedAt: string|null,
     *     member: array{id: string, fullName: string, membershipNumber: string|null},
     *     submission: array{id: string, paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null
     * }
     */
    public function detail(): array
    {
        /** @var JoiningFeeObligation $obligation */
        $obligation = $this->resource;
        $submission = $obligation->latestActiveSubmission();

        return [
            'id' => (string) $obligation->id,
            'status' => $obligation->status->value,
            'label' => $obligation->label(),
            'dueDate' => $obligation->due_date?->toDateString(),
            'isOverdue' => $obligation->isPastDue(),
            'amountCents' => $obligation->amount_cents,
            'rejectionReason' => $obligation->rejection_reason,
            'verifiedAt' => $obligation->verified_at?->toIso8601String(),
            'member' => [
                'id' => (string) $obligation->member_profile_id,
                'fullName' => $obligation->memberProfile?->user?->name ?? 'Member',
                'membershipNumber' => $obligation->memberProfile?->membership_number,
            ],
            'submission' => $this->mapSubmission($submission),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var JoiningFeeObligation $obligation */
        $obligation = $this->resource;
        $submission = $obligation->relationLoaded('submissions')
            ? $obligation->submissions->first()
            : $obligation->latestActiveSubmission();

        return [
            'id' => (string) $obligation->id,
            'memberProfileId' => (string) $obligation->member_profile_id,
            'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
            'label' => $obligation->label(),
            'dueDate' => $obligation->due_date?->toDateString(),
            'isOverdue' => $obligation->isPastDue(),
            'amountCents' => $obligation->amount_cents,
            'status' => $obligation->status->value,
            'paymentReference' => $submission?->reference,
            'submittedAt' => $submission?->submitted_at?->toIso8601String(),
            'verifiedAt' => $obligation->verified_at?->toIso8601String(),
        ];
    }

    /**
     * @return array{id: string, paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null
     */
    private function mapSubmission(?JoiningFeeSubmission $submission): ?array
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
