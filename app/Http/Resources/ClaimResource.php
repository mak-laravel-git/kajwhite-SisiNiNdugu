<?php

namespace App\Http\Resources;

use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\ClaimEvent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Serialises a claim into the camelCase `Claim` shape the claim pages
 * (resources/js/lib/types.ts) consume. Documents are listed by id only: the
 * files themselves are private and only reachable through authorised routes.
 *
 * @mixin Claim
 */
class ClaimResource extends JsonResource
{
    public static $wrap = null;

    private bool $memberView = false;

    /**
     * Hide admin identities: a member sees "SNN Admin" in the timeline.
     */
    public function asMember(): static
    {
        $this->memberView = true;

        return $this;
    }

    /**
     * @param  LengthAwarePaginator<int, Claim>  $paginator
     * @return array{items: list<array<string, mixed>>, pagination: array{currentPage: int, lastPage: int, total: int, perPage: int}}
     */
    public static function page(LengthAwarePaginator $paginator): array
    {
        return [
            'items' => collect($paginator->items())
                ->map(fn (Claim $claim): array => self::make($claim)->resolve())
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
        return [
            'id' => (string) $this->id,
            'claimReference' => $this->reference,
            'memberId' => (string) $this->member_profile_id,
            'memberName' => $this->memberProfile->user->name,
            'membershipNumber' => $this->memberProfile->membership_number,
            'deceasedName' => $this->deceased_name,
            'relationship' => $this->relationship->value,
            'dateOfDeath' => $this->date_of_death->toDateString(),
            'description' => $this->description,
            'nextOfKinName' => $this->next_of_kin_name,
            'nextOfKinContact' => $this->next_of_kin_phone,
            'status' => $this->status->value,
            'adminNotes' => $this->admin_notes ?? '',
            'submittedAt' => $this->submitted_at->toIso8601String(),
            'relatedCampaignId' => null,
            'supportingDocuments' => $this->whenLoaded('documents', fn () => $this->documents->map(fn (ClaimDocument $document): array => [
                'id' => (string) $document->id,
                'name' => $document->original_name,
                'type' => $document->mime_type,
                'size' => $document->size,
                'uploadedAt' => $document->created_at->toIso8601String(),
            ])->values()->all(), []),
            'timeline' => $this->whenLoaded('events', fn () => $this->events->map(fn (ClaimEvent $event): array => [
                'date' => $event->created_at->toIso8601String(),
                'event' => $event->event,
                'actor' => $this->actorName($event),
                'note' => $event->note,
            ])->values()->all(), []),
        ];
    }

    private function actorName(ClaimEvent $event): string
    {
        if ($event->actor === null) {
            return 'System';
        }

        $isOwner = $event->actor_id === $this->memberProfile->user_id;

        return $this->memberView && ! $isOwner ? 'SNN Admin' : $event->actor->name;
    }
}
