<?php

namespace App\Services;

use App\Enums\JoiningFeeStatusEnum;
use App\Models\JoiningFeeObligation;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class JoiningFeeDirectoryService
{
    public const PER_PAGE = 12;

    /**
     * Admin joining-fee list with member search and status filter.
     *
     * @return LengthAwarePaginator<int, JoiningFeeObligation>
     */
    public function paginate(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return JoiningFeeObligation::query()
            ->with([
                'memberProfile.user',
                'submissions' => fn ($query) => $query
                    ->where('status', 'submitted')
                    ->latest('submitted_at'),
            ])
            ->when(JoiningFeeStatusEnum::tryFrom($status) !== null, fn (Builder $query) => $query->where('status', $status))
            ->when($status === 'overdue', fn (Builder $query) => $query->pastDue())
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->whereHas(
                    'memberProfile.user',
                    fn (Builder $user) => $user->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%"),
                );
            })
            ->latest('updated_at')
            ->latest('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * Fees awaiting admin verification (for page description counts).
     */
    public function pendingSubmittedCount(): int
    {
        return JoiningFeeObligation::query()
            ->where('status', JoiningFeeStatusEnum::SUBMITTED)
            ->count();
    }
}
