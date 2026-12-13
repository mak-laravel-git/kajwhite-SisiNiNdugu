<?php

namespace App\Http\Resources;

use App\Models\MembershipChangeRequest;
use App\Services\FamilyMemberService;
use App\Services\MemberProfileService;
use App\Services\NextOfKinService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MembershipChangeRequest
 */
class MembershipChangeRequestResource extends JsonResource
{
    public static $wrap = null;

    public function __construct($resource, private readonly bool $withCurrent = false)
    {
        parent::__construct($resource);
    }

    /**
     * @param  LengthAwarePaginator<int, MembershipChangeRequest>  $paginator
     * @return array{items: list<array<string, mixed>>, pagination: array{currentPage: int, lastPage: int, total: int, perPage: int}}
     */
    public static function page(LengthAwarePaginator $paginator): array
    {
        return [
            'items' => collect($paginator->items())
                ->map(fn (MembershipChangeRequest $request): array => (new self($request))->resolve())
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
        $profile = $this->memberProfile;
        $user = $profile?->user;

        $data = [
            'id' => (string) $this->id,
            'status' => $this->status->value,
            'message' => $this->message,
            'proposed' => $this->normalizeProposed($this->proposed ?? []),
            'adminResponse' => $this->admin_response,
            'submittedAt' => $this->created_at?->toIso8601String(),
            'resolvedAt' => $this->resolved_at?->toIso8601String(),
            'member' => [
                'id' => (string) ($profile?->id ?? ''),
                'fullName' => $user?->name ?? '',
                'email' => $user?->email ?? '',
                'membershipNumber' => $profile?->membership_number,
            ],
            'requesterName' => $this->requester?->name ?? $user?->name ?? '',
            'reviewerName' => $this->reviewer?->name,
        ];

        if ($this->withCurrent) {
            $data['current'] = $this->currentSnapshot();
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $proposed
     * @return array<string, mixed>
     */
    private function normalizeProposed(array $proposed): array
    {
        $out = [];

        if (isset($proposed['profile']) && is_array($proposed['profile'])) {
            $out['profile'] = $proposed['profile'];
        }

        if (isset($proposed['next_of_kin']) && is_array($proposed['next_of_kin'])) {
            $out['nextOfKin'] = $proposed['next_of_kin'];
        }

        if (isset($proposed['family']) && is_array($proposed['family'])) {
            $out['family'] = [
                'add' => $proposed['family']['add'] ?? [],
                'update' => collect($proposed['family']['update'] ?? [])
                    ->map(fn (array $row): array => [
                        'id' => (string) $row['id'],
                        'name' => $row['name'],
                        'relationship' => $row['relationship'],
                    ])
                    ->values()
                    ->all(),
                'remove' => collect($proposed['family']['remove'] ?? [])
                    ->map(fn ($id): string => (string) $id)
                    ->values()
                    ->all(),
            ];
        }

        return $out;
    }

    /**
     * @return array{profile: array<string, mixed>, nextOfKin: array<string, string>, family: list<array{id: string, name: string, relationship: string}>}
     */
    private function currentSnapshot(): array
    {
        $profile = $this->memberProfile;
        $user = $profile?->user;

        return [
            'profile' => $user
                ? app(MemberProfileService::class)->forUser($user)
                : ['name' => '', 'email' => '', 'phone' => '', 'country' => 'USA', 'state' => '', 'city' => '', 'avatar' => null, 'pendingEmail' => null],
            'nextOfKin' => app(NextOfKinService::class)->forProfile($profile),
            'family' => app(FamilyMemberService::class)->forProfile($profile),
        ];
    }
}
