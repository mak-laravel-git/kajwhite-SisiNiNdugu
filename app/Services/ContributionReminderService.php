<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\CampaignObligation;
use App\Models\User;
use App\Notifications\ContributionReminderNotification;
use Illuminate\Support\Facades\DB;

class ContributionReminderService
{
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
