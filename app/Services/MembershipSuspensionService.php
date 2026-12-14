<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Notifications\MembershipStatusNotification;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class MembershipSuspensionService
{
    public const REASON_OVERDUE_CONTRIBUTIONS = 'overdue_contributions';

    /**
     * Suspend approved members who still have unpaid/overdue/rejected obligations
     * after the campaign due_at plus the configured grace period.
     *
     * @return array{count: int, profiles: list<MemberProfile>}
     */
    public function suspendForOverdueContributions(?CarbonInterface $asOf = null, bool $dryRun = false): array
    {
        $asOf ??= now();
        $graceDays = MemberProfile::suspensionGraceDays();
        $cutoff = $asOf->copy()->subDays($graceDays);

        $profiles = MemberProfile::query()
            ->with('user')
            ->where('membership_status', MembershipStatusEnum::APPROVED)
            ->whereHas('campaignObligations', function ($obligations) use ($cutoff): void {
                $obligations
                    ->whereIn('status', [
                        CampaignObligationStatusEnum::Unpaid,
                        CampaignObligationStatusEnum::Overdue,
                        CampaignObligationStatusEnum::Rejected,
                    ])
                    ->whereHas('campaign', function ($campaign) use ($cutoff): void {
                        $campaign->whereNotNull('due_at')
                            ->where('due_at', '<=', $cutoff);
                    });
            })
            ->orderBy('id')
            ->get()
            ->all();

        if ($profiles === [] || $dryRun) {
            return [
                'count' => count($profiles),
                'profiles' => $profiles,
            ];
        }

        $suspended = [];

        foreach ($profiles as $profile) {
            if ($this->suspendProfile($profile, $asOf)) {
                $suspended[] = $profile->fresh(['user']) ?? $profile;
            }
        }

        return [
            'count' => count($suspended),
            'profiles' => $suspended,
        ];
    }

    private function suspendProfile(MemberProfile $profile, CarbonInterface $asOf): bool
    {
        return (bool) DB::transaction(function () use ($profile, $asOf): bool {
            $locked = MemberProfile::query()
                ->whereKey($profile->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || $locked->membership_status !== MembershipStatusEnum::APPROVED) {
                return false;
            }

            $locked->update([
                'membership_status' => MembershipStatusEnum::SUSPENDED,
                'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
                'suspended_at' => $asOf,
                'suspension_reason' => self::REASON_OVERDUE_CONTRIBUTIONS,
            ]);

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_SUSPENDED,
                'actor_id' => null,
                'reason' => self::REASON_OVERDUE_CONTRIBUTIONS,
                'note' => null,
                'reapply_after' => null,
            ]);

            $locked->loadMissing('user');

            AdminActivity::create([
                'admin_id' => null,
                'action' => 'Suspended member for overdue contributions',
                'target' => $this->targetLabel($locked),
            ]);

            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::SUSPENDED));

            return true;
        });
    }

    private function targetLabel(MemberProfile $profile): string
    {
        $name = $profile->user->name;
        $number = $profile->membership_number;

        return $number !== null ? "{$name} (#{$number})" : $name;
    }
}
