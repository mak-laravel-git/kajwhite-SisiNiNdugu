<?php

namespace App\Services;

use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\ContributionReminderNotification;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class ContributionReminderService
{
    /** How long before the deadline the automatic reminder goes out. */
    private const DUE_SOON_DAYS = 2;

    /**
     * The scheduled reminders: once shortly before the deadline and once when
     * it has just passed. Obligations long past due are left alone, so old
     * records are not emailed in bulk.
     *
     * @return array{dueSoon: int, overdue: int}
     */
    public function sendAutomatic(): array
    {
        $overdueWindow = max(1, MemberProfile::suspensionGraceDays());

        return [
            'dueSoon' => $this->sendOnce('due_soon_reminded_at', now(), now()->addDays(self::DUE_SOON_DAYS)->endOfDay()),
            'overdue' => $this->sendOnce('overdue_reminded_at', now()->subDays($overdueWindow), now()),
        ];
    }

    /**
     * Email every member who still owes on a campaign due in the given period
     * and has not had this reminder yet.
     */
    private function sendOnce(string $column, CarbonInterface $dueAfter, CarbonInterface $dueUntil): int
    {
        $sent = 0;

        CampaignObligation::query()
            ->owed()
            ->whereNull($column)
            ->whereHas('campaign', fn (Builder $campaign) => $campaign
                ->where('due_at', '>', $dueAfter)
                ->where('due_at', '<=', $dueUntil))
            ->whereHas('memberProfile', fn (Builder $profile) => $profile->whereIn('membership_status', [
                MembershipStatusEnum::APPROVED,
                MembershipStatusEnum::SUSPENDED,
            ]))
            ->with(['campaign', 'memberProfile.user'])
            ->chunkById(100, function (Collection $obligations) use ($column, &$sent): void {
                foreach ($obligations as $obligation) {
                    // Claim the row first so overlapping runs cannot send twice.
                    $claimed = CampaignObligation::query()
                        ->whereKey($obligation->getKey())
                        ->whereNull($column)
                        ->update([$column => now()]);

                    if ($claimed === 0) {
                        continue;
                    }

                    $obligation->memberProfile->user->notify(new ContributionReminderNotification($obligation));
                    $sent++;
                }
            });

        return $sent;
    }

    /**
     * Email the member about money still owed. At most once a day per record.
     * Returns false when nothing is owed or a reminder already went out today.
     */
    public function remind(CampaignObligation $obligation, User $admin): bool
    {
        return (bool) DB::transaction(function () use ($obligation, $admin): bool {
            $locked = CampaignObligation::query()
                ->whereKey($obligation->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || ! $locked->canBeReminded()) {
                return false;
            }

            $locked->load(['campaign', 'memberProfile.user']);
            $member = $locked->memberProfile->user;

            $locked->update(['last_reminded_at' => now()]);
            $member->notify(new ContributionReminderNotification($locked));

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Sent contribution reminder',
                'target' => $member->name,
            ]);

            return true;
        });
    }
}
