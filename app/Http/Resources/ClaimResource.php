<?php

namespace App\Http\Resources;

use App\Enums\ClaimDocumentSourceEnum;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\ClaimEvent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;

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
            'relatedCampaignId' => ($campaignId = $this->relationLoaded('campaign')
                ? $this->campaign?->id
                : $this->campaign()->value('id')) !== null
                    ? (string) $campaignId
                    : null,
            'supportingDocuments' => $this->whenLoaded('documents', fn () => $this->mapDocuments($this->documents), []),
            'evidenceBatches' => $this->when(
                $this->relationLoaded('documents') && $this->relationLoaded('events'),
                fn () => $this->evidenceBatches(),
                [],
            ),
            'timeline' => $this->whenLoaded('events', fn () => $this->events->map(fn (ClaimEvent $event): array => [
                'id' => (string) $event->id,
                'date' => $event->created_at->toIso8601String(),
                'event' => $event->event,
                'actor' => $this->actorName($event),
                'note' => $event->note,
            ])->values()->all(), []),
        ];
    }

    /**
     * @param  Collection<int, ClaimDocument>  $documents
     * @return list<array<string, mixed>>
     */
    private function mapDocuments(Collection $documents): array
    {
        return $documents->map(fn (ClaimDocument $document): array => [
            'id' => (string) $document->id,
            'name' => $document->original_name,
            'type' => $document->mime_type,
            'documentType' => $document->type->value,
            'documentTypeLabel' => $document->type->label(),
            'source' => $document->source->value,
            'sourceLabel' => $document->source->label(),
            'claimEventId' => $document->claim_event_id !== null ? (string) $document->claim_event_id : null,
            'size' => $document->size,
            'uploadedAt' => $document->created_at->toIso8601String(),
        ])->values()->all();
    }

    /**
     * Group evidence for admin/member review: original batch + each info reply.
     *
     * @return list<array{key: string, label: string, note: string|null, submittedAt: string|null, documents: list<array<string, mixed>>}>
     */
    private function evidenceBatches(): array
    {
        $documents = $this->documents;
        $batches = [];

        $initial = $documents->filter(
            fn (ClaimDocument $document): bool => $document->source === ClaimDocumentSourceEnum::Initial,
        );

        $batches[] = [
            'key' => 'initial',
            'label' => ClaimDocumentSourceEnum::Initial->label(),
            'note' => null,
            'submittedAt' => $this->submitted_at?->toIso8601String(),
            'documents' => $this->mapDocuments($initial),
        ];

        $replyEvents = $this->events
            ->filter(fn (ClaimEvent $event): bool => $event->event === ClaimEvent::EVENT_ADDITIONAL_INFORMATION)
            ->values();

        foreach ($replyEvents as $index => $event) {
            $replyDocs = $documents->filter(
                fn (ClaimDocument $document): bool => $document->claim_event_id === $event->id,
            );

            $batches[] = [
                'key' => 'reply-'.$event->id,
                'label' => $replyEvents->count() > 1
                    ? 'Additional information #'.($index + 1)
                    : ClaimDocumentSourceEnum::InformationReply->label(),
                'note' => $event->note,
                'submittedAt' => $event->created_at->toIso8601String(),
                'documents' => $this->mapDocuments($replyDocs),
            ];
        }

        // Orphan reply docs (legacy / missing event link) still surface.
        $linkedIds = $replyEvents->pluck('id')->all();
        $orphans = $documents->filter(
            fn (ClaimDocument $document): bool => $document->source === ClaimDocumentSourceEnum::InformationReply
                && ($document->claim_event_id === null || ! in_array($document->claim_event_id, $linkedIds, true)),
        );

        if ($orphans->isNotEmpty()) {
            $batches[] = [
                'key' => 'reply-orphan',
                'label' => ClaimDocumentSourceEnum::InformationReply->label(),
                'note' => null,
                'submittedAt' => $orphans->min('created_at')?->toIso8601String(),
                'documents' => $this->mapDocuments($orphans),
            ];
        }

        return $batches;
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
