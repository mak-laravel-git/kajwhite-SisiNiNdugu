<?php

namespace App\Services;

use App\Enums\MemberStatusEnum;
use App\Models\MemberProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class MemberDirectoryService
{
    public const APPLICATIONS_PER_PAGE = 10;

    public const MEMBERS_PER_PAGE = 12;

    /**
     * Applications awaiting a decision (or rejected), newest first.
     *
     * @return LengthAwarePaginator<int, MemberProfile>
     */
    public function applications(string $search = '', string $status = 'pending_approval'): LengthAwarePaginator
    {
        $reviewStatuses = [MemberStatusEnum::PENDING_APPROVAL->value, MemberStatusEnum::REJECTED->value];

        return $this->baseQuery()
            ->whereIn('status', $reviewStatuses)
            ->when(
                in_array($status, $reviewStatuses, true),
                fn (Builder $query) => $query->where('status', $status),
            )
            ->when($search !== '', fn (Builder $query) => $this->searchUser($query, $search))
            ->latest('applied_at')
            ->paginate(self::APPLICATIONS_PER_PAGE)
            ->withQueryString();
    }

    /**
     * Members directory: numbered members first. Unreviewed applications are
     * hidden unless their status is explicitly filtered.
     *
     * @return LengthAwarePaginator<int, MemberProfile>
     */
    public function members(string $search = '', string $status = 'all', string $state = 'all'): LengthAwarePaginator
    {
        $reviewStatuses = [MemberStatusEnum::PENDING_APPROVAL->value, MemberStatusEnum::REJECTED->value];

        return $this->baseQuery()
            ->when(
                MemberStatusEnum::tryFrom($status) !== null,
                fn (Builder $query) => $query->where('status', $status),
                fn (Builder $query) => $query->whereNotIn('status', $reviewStatuses),
            )
            ->when($state !== 'all' && $state !== '', fn (Builder $query) => $query->where('state', $state))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('phone', 'like', "%{$search}%")
                        ->orWhere('membership_number', $search);
                    $this->searchUser($query, $search, orWhere: true);
                });
            })
            ->orderByRaw('membership_number is null')
            ->orderBy('membership_number')
            ->orderBy('id')
            ->paginate(self::MEMBERS_PER_PAGE)
            ->withQueryString();
    }

    /**
     * States present among all profiles, for the filter dropdown.
     *
     * @return Collection<int, string>
     */
    public function stateOptions(): Collection
    {
        return MemberProfile::query()->distinct()->orderBy('state')->pluck('state');
    }

    /**
     * @return Builder<MemberProfile>
     */
    private function baseQuery(): Builder
    {
        return MemberProfile::query()->with(['user', 'nextOfKin', 'familyMembers']);
    }

    /**
     * @param  Builder<MemberProfile>  $query
     */
    private function searchUser(Builder $query, string $search, bool $orWhere = false): void
    {
        $method = $orWhere ? 'orWhereHas' : 'whereHas';

        $query->{$method}('user', function (Builder $query) use ($search): void {
            $query->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%");
        });
    }
}
