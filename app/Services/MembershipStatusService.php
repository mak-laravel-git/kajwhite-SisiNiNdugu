<?php

namespace App\Services;

use App\Enums\MemberStatusEnum;
use App\Models\MemberProfile;
use Carbon\CarbonInterface;

class MembershipStatusService
{
    /**
     * Page payload for /member/membership. Empty shell when the account has no profile yet.
     *
     * @return array{
     *     hasProfile: bool,
     *     fullName: string,
     *     membershipNumber: int|string|null,
     *     status: string|null,
     *     appliedAt: string|null,
     *     approvedAt: string|null,
     *     rejectedAt: string|null,
     *     rejectionReason: string|null,
     *     removedAt: string|null,
     *     removalReason: string|null,
     *     reapplicationEligibleAt: string|null,
     *     probation: array{
     *         startDate: string|null,
     *         endDate: string|null,
     *         daysTotal: int,
     *         daysCompleted: int,
     *         daysRemaining: int,
     *         percent: int,
     *         active: bool
     *     }|null,
     *     eligibility: array{isEligible: bool, label: string, message: string},
     *     timeline: list<array{key: string, label: string, at: string|null, detail: string|null}>,
     *     joiningFee: null
     * }
     */
    public function forProfile(?MemberProfile $profile): array
    {
        if ($profile === null) {
            return $this->empty();
        }

        $profile->loadMissing('user');

        return [
            'hasProfile' => true,
            'fullName' => $profile->user->name,
            'membershipNumber' => $profile->membership_number,
            'status' => $profile->status->value,
            'appliedAt' => $profile->applied_at?->toIso8601String(),
            'approvedAt' => $profile->approved_at?->toIso8601String(),
            'rejectedAt' => $profile->rejected_at?->toIso8601String(),
            'rejectionReason' => $profile->rejection_reason,
            'removedAt' => $profile->removed_at?->toIso8601String(),
            'removalReason' => $profile->removal_reason,
            'reapplicationEligibleAt' => $profile->reapplication_eligible_at?->toIso8601String(),
            'probation' => $this->probation($profile),
            'eligibility' => $this->eligibility($profile),
            'timeline' => $this->timeline($profile),
            'joiningFee' => null,
        ];
    }

    /**
     * @return array{
     *     hasProfile: bool,
     *     fullName: string,
     *     membershipNumber: null,
     *     status: null,
     *     appliedAt: null,
     *     approvedAt: null,
     *     rejectedAt: null,
     *     rejectionReason: null,
     *     removedAt: null,
     *     removalReason: null,
     *     reapplicationEligibleAt: null,
     *     probation: null,
     *     eligibility: array{isEligible: bool, label: string, message: string},
     *     timeline: list<array{key: string, label: string, at: string|null, detail: string|null}>,
     *     joiningFee: null
     * }
     */
    private function empty(): array
    {
        return [
            'hasProfile' => false,
            'fullName' => '',
            'membershipNumber' => null,
            'status' => null,
            'appliedAt' => null,
            'approvedAt' => null,
            'rejectedAt' => null,
            'rejectionReason' => null,
            'removedAt' => null,
            'removalReason' => null,
            'reapplicationEligibleAt' => null,
            'probation' => null,
            'eligibility' => [
                'isEligible' => false,
                'label' => 'No membership record',
                'message' => 'Complete registration to start your membership application.',
            ],
            'timeline' => [],
            'joiningFee' => null,
        ];
    }

    /**
     * @return array{
     *     startDate: string|null,
     *     endDate: string|null,
     *     daysTotal: int,
     *     daysCompleted: int,
     *     daysRemaining: int,
     *     percent: int,
     *     active: bool
     * }|null
     */
    private function probation(MemberProfile $profile): ?array
    {
        if ($profile->probation_start_date === null || $profile->probation_end_date === null) {
            return null;
        }

        $start = $profile->probation_start_date->copy()->startOfDay();
        $end = $profile->probation_end_date->copy()->startOfDay();
        $today = now()->startOfDay();

        $daysTotal = max(1, (int) $start->diffInDays($end));
        $daysCompleted = (int) max(0, min($daysTotal, $start->diffInDays($today)));
        $daysRemaining = (int) max(0, $today->diffInDays($end, false));

        if ($today->greaterThanOrEqualTo($end)) {
            $daysRemaining = 0;
            $daysCompleted = $daysTotal;
        }

        return [
            'startDate' => $profile->probation_start_date->toIso8601String(),
            'endDate' => $profile->probation_end_date->toIso8601String(),
            'daysTotal' => $daysTotal,
            'daysCompleted' => $daysCompleted,
            'daysRemaining' => $daysRemaining,
            'percent' => (int) round(($daysCompleted / $daysTotal) * 100),
            'active' => $profile->status === MemberStatusEnum::PROBATIONARY,
        ];
    }

    /**
     * @return array{isEligible: bool, label: string, message: string}
     */
    private function eligibility(MemberProfile $profile): array
    {
        return match ($profile->status) {
            MemberStatusEnum::ELIGIBLE => [
                'isEligible' => true,
                'label' => 'Eligible',
                'message' => 'You meet the current requirements for bereavement support.',
            ],
            MemberStatusEnum::PROBATIONARY => [
                'isEligible' => false,
                'label' => 'Probationary',
                'message' => 'Complete the 90-day probation and all required contributions to become eligible.',
            ],
            MemberStatusEnum::PENDING_APPROVAL => [
                'isEligible' => false,
                'label' => 'Pending approval',
                'message' => 'Your application is under review. A membership number is assigned after approval.',
            ],
            MemberStatusEnum::REJECTED => [
                'isEligible' => false,
                'label' => 'Not eligible',
                'message' => 'Your application was not approved. Contact SNN if you need support.',
            ],
            MemberStatusEnum::REMOVED, MemberStatusEnum::TERMINATED => [
                'isEligible' => false,
                'label' => 'Not eligible',
                'message' => 'Your membership is no longer active. Check the reapplication date below if available.',
            ],
            MemberStatusEnum::OVERDUE_CONTRIBUTION => [
                'isEligible' => false,
                'label' => 'Overdue contribution',
                'message' => 'Resolve outstanding contributions to restore good standing.',
            ],
            default => [
                'isEligible' => false,
                'label' => 'In progress',
                'message' => 'Continue meeting membership requirements to become eligible.',
            ],
        };
    }

    /**
     * @return list<array{key: string, label: string, at: string|null, detail: string|null}>
     */
    private function timeline(MemberProfile $profile): array
    {
        $events = [];

        $this->pushEvent($events, 'applied', 'Application submitted', $profile->applied_at);
        $this->pushEvent($events, 'approved', 'Membership approved', $profile->approved_at, $profile->membership_number
            ? 'Membership #'.$profile->membership_number
            : null);
        $this->pushEvent($events, 'probation_started', 'Probation started', $profile->probation_start_date);
        $this->pushEvent($events, 'probation_ends', 'Probation ends', $profile->probation_end_date);
        $this->pushEvent($events, 'rejected', 'Application rejected', $profile->rejected_at, $profile->rejection_reason);
        $this->pushEvent($events, 'removed', 'Membership removed', $profile->removed_at, $profile->removal_reason);
        $this->pushEvent($events, 'reapply', 'Eligible to reapply', $profile->reapplication_eligible_at);

        usort($events, function (array $a, array $b): int {
            if ($a['at'] === null && $b['at'] === null) {
                return 0;
            }

            if ($a['at'] === null) {
                return 1;
            }

            if ($b['at'] === null) {
                return -1;
            }

            return strcmp($a['at'], $b['at']);
        });

        return array_values($events);
    }

    /**
     * @param  list<array{key: string, label: string, at: string|null, detail: string|null}>  $events
     */
    private function pushEvent(array &$events, string $key, string $label, ?CarbonInterface $at, ?string $detail = null): void
    {
        if ($at === null && $detail === null) {
            return;
        }

        if ($at === null) {
            return;
        }

        $events[] = [
            'key' => $key,
            'label' => $label,
            'at' => $at->toIso8601String(),
            'detail' => $detail,
        ];
    }
}
