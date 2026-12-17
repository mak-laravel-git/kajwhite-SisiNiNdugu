<?php

namespace App\Services;

use App\Enums\ClaimStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\Claim;
use App\Models\FamilyMemberChange;
use App\Models\MemberProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class ClaimDirectoryService
{
    public const PER_PAGE = 10;

    /**
     * A member's own claims, newest first.
     *
     * @return Collection<int, Claim>
     */
    public function forMember(MemberProfile $profile): Collection
    {
        return $profile->claims()->with('memberProfile.user')->latest('submitted_at')->latest('id')->get();
    }

    /**
     * Admin list with search (deceased, member, reference) and status filter.
     *
     * @return LengthAwarePaginator<int, Claim>
     */
    public function paginate(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return Claim::query()
            ->with('memberProfile.user')
            ->when(ClaimStatusEnum::tryFrom($status) !== null, fn (Builder $query) => $query->where('status', $status))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('deceased_name', 'like', "%{$search}%")
                        ->orWhere('reference', 'like', "%{$search}%")
                        ->orWhereHas('memberProfile.user', fn (Builder $user) => $user->where('name', 'like', "%{$search}%"));
                });
            })
            ->latest('submitted_at')
            ->latest('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * Oldest open claims first, for the admin dashboard.
     *
     * @return Collection<int, Claim>
     */
    public function pending(int $limit = 5): Collection
    {
        return Claim::query()
            ->with('memberProfile.user')
            ->whereIn('status', array_map(fn (ClaimStatusEnum $status): string => $status->value, ClaimStatusEnum::open()))
            ->oldest('submitted_at')
            ->limit($limit)
            ->get();
    }

    /**
     * Counts per status for the admin filter chips.
     *
     * @return array<string, int>
     */
    public function statusCounts(): array
    {
        return Claim::query()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status')->map(fn ($total): int => (int) $total)->all();
    }

    /**
     * Claims waiting for an admin decision.
     */
    public function openCount(): int
    {
        return Claim::query()->whereIn('status', array_map(fn (ClaimStatusEnum $status): string => $status->value, ClaimStatusEnum::open()))->count();
    }

    /**
     * Review context shown next to a claim: does the named relative appear in
     * the member's family record, and is the member currently eligible?
     *
     * @return array{familyRecordMatch: bool, memberEligible: bool, nextOfKinMatch: bool, familyChanges: list<array<string, string|null>>}
     */
    public function reviewFlags(Claim $claim): array
    {
        $profile = $claim->memberProfile()->with('nextOfKin')->first() ?? $claim->memberProfile;
        $relationship = $claim->relationship->familyRelationship();
        $name = mb_strtolower(trim($claim->deceased_name));

        $match = $claim->relationship->familyRelationship() === null
            ? $name === mb_strtolower(trim($profile->user->name))
            : $profile->familyMembers()
                ->active()
                ->where('relationship', $relationship->value)
                ->whereRaw('lower(name) = ?', [$name])
                ->exists();

        $registeredKin = $profile->nextOfKin;
        $nextOfKinMatch = $registeredKin !== null
            && mb_strtolower(trim($registeredKin->name)) === mb_strtolower(trim($claim->next_of_kin_name))
            && preg_replace('/\D+/', '', $registeredKin->phone) === preg_replace('/\D+/', '', $claim->next_of_kin_phone);

        return [
            'familyRecordMatch' => $match,
            'memberEligible' => $profile->membership_status === MembershipStatusEnum::APPROVED
                && $profile->eligibility_status === EligibilityStatusEnum::ELIGIBLE,
            'nextOfKinMatch' => $nextOfKinMatch,
            'familyChanges' => $relationship === null ? [] : $this->familyChangesFor($profile, $name),
        ];
    }

    /**
     * History worth checking for a named relative: any record that carries or
     * carried that name and was added, changed or switched after registration.
     * Matched on name alone so that a changed relationship still shows up.
     *
     * @return list<array<string, string|null>>
     */
    private function familyChangesFor(MemberProfile $profile, string $name): array
    {
        $recordIds = FamilyMemberChange::query()
            ->where('member_profile_id', $profile->id)
            ->where(fn ($query) => $query
                ->whereRaw('lower(new_name) = ?', [$name])
                ->orWhereRaw('lower(old_name) = ?', [$name]))
            ->pluck('family_member_id');

        return FamilyMemberChange::query()
            ->whereIn('family_member_id', $recordIds)
            ->where(fn ($query) => $query
                ->where('action', '!=', FamilyMemberChange::ACTION_ADDED)
                ->orWhere('source', '!=', FamilyMemberChange::SOURCE_REGISTRATION))
            ->with(['changedBy', 'approvedBy'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (FamilyMemberChange $change): array => app(FamilyMemberService::class)->present($change))
            ->values()
            ->all();
    }

    /**
     * Members an admin can file a claim for, with the next of kin to prefill.
     *
     * @return Collection<int, MemberProfile>
     */
    public function claimableMembers(): Collection
    {
        return MemberProfile::query()
            ->with(['user', 'nextOfKin'])
            ->whereNotNull('membership_number')
            ->where('membership_status', MembershipStatusEnum::APPROVED)
            ->orderBy('membership_number')
            ->get();
    }
}
