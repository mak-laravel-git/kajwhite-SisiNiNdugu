<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\CampaignObligation;
use App\Models\FamilyMemberChange;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Notifications\AdminAlertNotification;
use App\Notifications\MembershipStatusNotification;
use App\Support\AdminNotifier;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MembershipReapplicationService
{
    private const LEGACY_FEE_COVERS_UNTIL = '2027-01-31';

    public function __construct(
        private MemberRegistrationService $registration,
        private JoiningFeeService $joiningFees,
    ) {}

    /**
     * Why a removed member cannot reapply yet, or null when they can.
     * Any other status cannot reapply at all.
     */
    public function blockedReason(MemberProfile $profile): ?string
    {
        if ($profile->membership_status !== MembershipStatusEnum::REMOVED) {
            return 'Only a removed member can reapply.';
        }

        if ($profile->reapplication_eligible_at?->isFuture()) {
            return 'You can reapply on '.$profile->reapplication_eligible_at->format('F j, Y').'.';
        }

        $unsettled = $profile->campaignObligations()
            ->whereIn('status', [
                ...CampaignObligation::owedStatuses(),
                CampaignObligationStatusEnum::Submitted,
            ])
            ->exists();

        if ($unsettled) {
            return 'Pay your outstanding contributions and wait for them to be verified before reapplying.';
        }

        return null;
    }

    /**
     * Whether the newest fee is paid and still covers today. A fee from before
     * the annual system counts until 31 January 2027.
     */
    public function hasPaidCurrentFee(MemberProfile $profile): bool
    {
        $fee = $profile->joiningFeeObligation()->first();

        return $fee !== null
            && $fee->status === JoiningFeeStatusEnum::VERIFIED
            && today()->lte($fee->covers_until ?? Date::parse(self::LEGACY_FEE_COVERS_UNTIL));
    }

    /**
     * Put a removed member back in the application queue on the same account,
     * with a new joining fee. The membership number is kept.
     *
     * @param  array<string, mixed>  $data  validated application input
     *
     * @throws ValidationException
     */
    public function reapply(MemberProfile $profile, array $data): void
    {
        DB::transaction(function () use ($profile, $data): void {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->firstOrFail();

            $blocked = $this->blockedReason($locked);

            if ($blocked !== null) {
                throw ValidationException::withMessages(['reapply' => $blocked]);
            }

            $locked->user->update(['name' => $data['name']]);

            // The removal columns stay until approval: they mark this as a reapplication.
            $locked->update([
                'phone' => $data['phone'],
                'country' => $data['country'],
                'state' => $data['state'],
                'city' => $data['city'],
                'membership_status' => MembershipStatusEnum::PENDING_APPROVAL,
                'eligibility_status' => EligibilityStatusEnum::NONE,
                'applied_at' => now(),
                'accepted_privacy_at' => now(),
                'accepted_terms_at' => now(),
                'approved_at' => null,
                'probation_start_date' => null,
                'probation_end_date' => null,
                'rejected_at' => null,
                'rejection_reason' => null,
                'suspended_at' => null,
                'suspension_reason' => null,
                'reviewed_by' => null,
            ]);

            $this->registration->replaceHousehold($locked, $data, FamilyMemberChange::SOURCE_REAPPLICATION);
            // A year that is already paid for is never charged twice.
            if (! $this->hasPaidCurrentFee($locked)) {
                $this->joiningFees->createUnpaid($locked);
            }

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_REAPPLIED,
                'actor_id' => $locked->user_id,
                'reason' => 'member_reapplied',
                'note' => null,
                'reapply_after' => null,
            ]);

            $locked->user->notify(new MembershipStatusNotification(
                MembershipStatusNotification::REAPPLICATION_RECEIVED,
            ));
            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::REAPPLICATION,
                $locked->user->name,
                route('admin.applications.show', $locked, false),
            ));
        });
    }
}
