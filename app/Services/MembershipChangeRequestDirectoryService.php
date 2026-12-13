<?php

namespace App\Services;

use App\Enums\ChangeRequestStatusEnum;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class MembershipChangeRequestDirectoryService
{
    private const PER_PAGE = 15;

    /**
     * @return LengthAwarePaginator<int, MembershipChangeRequest>
     */
    public function paginate(string $search = '', string $status = 'pending'): LengthAwarePaginator
    {
        return MembershipChangeRequest::query()
            ->with(['memberProfile.user', 'requester', 'reviewer'])
            ->when(
                $status !== 'all' && ChangeRequestStatusEnum::tryFrom($status) !== null,
                fn (Builder $query) => $query->where('status', $status),
            )
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->whereHas('memberProfile.user', function (Builder $userQuery) use ($search): void {
                    $userQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return list<MembershipChangeRequest>
     */
    public function forProfile(MemberProfile $profile): array
    {
        return MembershipChangeRequest::query()
            ->where('member_profile_id', $profile->id)
            ->with(['reviewer'])
            ->latest()
            ->get()
            ->all();
    }

    public function pendingForProfile(MemberProfile $profile): ?MembershipChangeRequest
    {
        return MembershipChangeRequest::query()
            ->where('member_profile_id', $profile->id)
            ->where('status', ChangeRequestStatusEnum::PENDING)
            ->latest()
            ->first();
    }

    public function pendingCount(): int
    {
        return MembershipChangeRequest::query()
            ->where('status', ChangeRequestStatusEnum::PENDING)
            ->count();
    }

    /**
     * @return list<array{id: string, memberName: string, submittedAt: string|null}>
     */
    public function pending(int $limit = 5): array
    {
        return MembershipChangeRequest::query()
            ->with(['memberProfile.user'])
            ->where('status', ChangeRequestStatusEnum::PENDING)
            ->latest()
            ->limit($limit)
            ->get()
            ->map(fn (MembershipChangeRequest $request): array => [
                'id' => (string) $request->id,
                'memberName' => $request->memberProfile?->user?->name ?? 'Member',
                'submittedAt' => $request->created_at?->toIso8601String(),
            ])
            ->all();
    }
}
