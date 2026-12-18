<?php

namespace App\Http\Resources;

use App\Enums\CampaignObligationStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Campaign
 */
class CampaignResource extends JsonResource
{
    public static $wrap = null;

    private bool $includePrivate = false;

    private ?CampaignObligation $memberObligation = null;

    public function forAdmin(): static
    {
        $this->includePrivate = true;

        return $this;
    }

    public function withObligation(?CampaignObligation $obligation): static
    {
        $this->memberObligation = $obligation;

        return $this;
    }

    /**
     * @param  LengthAwarePaginator<int, Campaign>  $paginator
     * @return array{items: list<array<string, mixed>>, pagination: array{currentPage: int, lastPage: int, total: int, perPage: int}}
     */
    public static function page(LengthAwarePaginator $paginator, bool $admin = false): array
    {
        return [
            'items' => collect($paginator->items())
                ->map(function (Campaign $campaign) use ($admin): array {
                    $resource = self::make($campaign);

                    return ($admin ? $resource->forAdmin() : $resource)->resolve();
                })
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
        /** @var Campaign $campaign */
        $campaign = $this->resource;
        $obligation = $this->memberObligation
            ?? ($campaign->relationLoaded('obligations') ? $campaign->obligations->first() : null);

        $goal = (int) $campaign->goal_amount_cents;
        $collectedCents = (int) ($campaign->collected_cents ?? $campaign->obligations()
            ->where('status', CampaignObligationStatusEnum::Paid)
            ->sum('amount_due_cents'));

        return [
            'id' => (string) $campaign->id,
            'claimId' => $campaign->claim_id !== null ? (string) $campaign->claim_id : null,
            'title' => $campaign->title,
            'deceasedName' => $campaign->deceased_name,
            'publicDescription' => $campaign->public_description,
            'privateNotes' => $this->includePrivate ? ($campaign->private_notes ?? '') : null,
            'goalAmountCents' => $campaign->goal_amount_cents,
            'amountPerMemberCents' => $campaign->amount_per_member_cents,
            'collectedCents' => $collectedCents,
            'progressPercent' => $goal > 0 ? min(100, (int) round($collectedCents / $goal * 100)) : 0,
            'dateOfLoss' => $campaign->date_of_loss?->toDateString(),
            'announcementAt' => $campaign->announcement_at?->toIso8601String(),
            'dueAt' => $campaign->due_at?->toIso8601String(),
            'expectedContributors' => $campaign->expected_contributors,
            'obligationCount' => $campaign->obligations_count ?? $campaign->obligations()->count(),
            'collectionMethod' => $campaign->collection_method->value,
            'authorizedDestination' => $this->includePrivate ? $campaign->authorized_destination : null,
            'visibility' => $campaign->visibility->value,
            'status' => $campaign->status->value,
            'myObligation' => $obligation === null ? null : [
                'id' => (string) $obligation->id,
                'amountDueCents' => $obligation->amount_due_cents,
                'status' => $obligation->status->value,
            ],
        ];
    }
}
