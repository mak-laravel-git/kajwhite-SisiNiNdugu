<?php

namespace App\Http\Resources;

use App\Models\MemberProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Serialises a member profile into the camelCase `Member` shape the admin UI
 * (resources/js/lib/types.ts) already consumes.
 *
 * @mixin MemberProfile
 */
class MemberProfileResource extends JsonResource
{
    public static $wrap = null;

    /**
     * Flatten a paginator into plain member arrays plus page metadata.
     *
     * @param  LengthAwarePaginator<int, MemberProfile>  $paginator
     * @return array{items: list<array<string, mixed>>, pagination: array{currentPage: int, lastPage: int, total: int, perPage: int}}
     */
    public static function page(LengthAwarePaginator $paginator): array
    {
        return [
            'items' => collect($paginator->items())
                ->map(fn (MemberProfile $profile): array => self::make($profile)->resolve())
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
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        // Lists preload `has_past_due`; single records look it up.
        $eligibility = $this->resource->effectiveEligibility(
            isset($this->resource->has_past_due) ? (bool) $this->resource->has_past_due : null,
        )->value;

        return [
            'id' => (string) $this->id,
            'userId' => (string) $this->user_id,
            'fullName' => $this->user->name,
            'email' => $this->user->email,
            'avatar' => $this->user->avatar,
            'pendingEmail' => $this->user->pending_email,
            'phone' => $this->phone,
            'country' => $this->country,
            'state' => $this->state,
            'city' => $this->city,
            'membershipNumber' => $this->membership_number,
            'membershipStatus' => $this->membership_status->value,
            'eligibilityStatus' => $eligibility,
            'status' => $eligibility !== 'none'
                ? $eligibility
                : $this->membership_status->value,
            'joiningFeeStatus' => $this->whenLoaded(
                'joiningFeeObligation',
                fn () => $this->joiningFeeObligation?->status->value,
            ),
            'nextOfKin' => [
                'name' => $this->nextOfKin?->name ?? '',
                'relationship' => $this->nextOfKin?->relationship ?? '',
                'contactNumber' => $this->nextOfKin?->phone ?? '',
            ],
            'family' => $this->familyMembers->whereNull('inactive_at')->values()->map(fn ($member): array => [
                'id' => (string) $member->id,
                'name' => $member->name,
                'relationship' => $member->relationship->value,
            ])->all(),
            'appliedAt' => $this->applied_at?->toIso8601String(),
            'approvedAt' => $this->approved_at?->toIso8601String(),
            'historicalContributionCents' => $this->historical_contribution_cents,
            'probationStartDate' => $this->probation_start_date?->toIso8601String(),
            'probationEndDate' => $this->probation_end_date?->toIso8601String(),
            'rejectedAt' => $this->rejected_at?->toIso8601String(),
            'rejectionReason' => $this->rejection_reason,
            'adminNotes' => $this->admin_notes ?? '',
            'removedAt' => $this->removed_at?->toIso8601String(),
            'removalReason' => $this->removal_reason,
            'reapplicationEligibleAt' => $this->reapplication_eligible_at?->toIso8601String(),
            'joiningFeeId' => '',
        ];
    }
}
