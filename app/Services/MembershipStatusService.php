<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\MemberProfile;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\App;

class MembershipStatusService
{
    /**
     * Page payload for /member/membership.
     *
     * @return array<string, mixed>
     */
    public function forProfile(?MemberProfile $profile): array
    {
        if ($profile === null) {
            return $this->empty();
        }

        $profile->loadMissing(['user', 'joiningFeeObligation']);

        $eligibility = $profile->effectiveEligibility();
        $removed = $profile->membership_status === MembershipStatusEnum::REMOVED;
        $pending = $profile->membership_status === MembershipStatusEnum::PENDING_APPROVAL;
        $blocked = $removed ? App::make(MembershipReapplicationService::class)->blockedReason($profile) : null;

        return [
            'hasProfile' => true,
            'fullName' => $profile->user->name,
            // A reapplying member keeps their number, but sees it again only once approved.
            'membershipNumber' => $pending ? null : $profile->membership_number,
            'status' => $eligibility !== EligibilityStatusEnum::NONE
                ? $eligibility->value
                : $profile->membership_status->value,
            'membershipStatus' => $profile->membership_status->value,
            'eligibilityStatus' => $eligibility->value,
            'reapply' => $removed ? ['canReapply' => $blocked === null, 'reason' => $blocked] : null,
            'appliedAt' => $profile->applied_at?->toIso8601String(),
            'approvedAt' => $profile->approved_at?->toIso8601String(),
            'membershipHistory' => app(MembershipPeriodService::class)->history($profile),
            'rejectedAt' => $profile->rejected_at?->toIso8601String(),
            'rejectionReason' => $profile->rejection_reason,
            'removedAt' => $removed ? $profile->removed_at?->toIso8601String() : null,
            'removalReason' => $removed ? $profile->removal_reason : null,
            'reapplicationEligibleAt' => $removed ? $profile->reapplication_eligible_at?->toIso8601String() : null,
            'probation' => $this->probation($profile),
            'eligibility' => $this->eligibility($profile, $eligibility),
            'timeline' => $this->timeline($profile),
            'joiningFee' => $profile->joiningFeeObligation === null ? null : [
                'status' => $profile->joiningFeeObligation->status->value,
                'dueDate' => $profile->joiningFeeObligation->due_date?->toDateString(),
                'isOverdue' => $profile->joiningFeeObligation->isPastDue(),
                'amountCents' => $profile->joiningFeeObligation->amount_cents,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function empty(): array
    {
        return [
            'hasProfile' => false,
            'fullName' => '',
            'membershipNumber' => null,
            'status' => null,
            'membershipStatus' => null,
            'eligibilityStatus' => null,
            'appliedAt' => null,
            'approvedAt' => null,
            'membershipHistory' => [],
            'rejectedAt' => null,
            'rejectionReason' => null,
            'removedAt' => null,
            'removalReason' => null,
            'reapplicationEligibleAt' => null,
            'reapply' => null,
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
     * @return array<string, mixed>|null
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
            'active' => $profile->eligibility_status === EligibilityStatusEnum::PROBATIONARY,
        ];
    }

    /**
     * @return array{isEligible: bool, label: string, message: string}
     */
    private function eligibility(MemberProfile $profile, EligibilityStatusEnum $eligibility): array
    {
        if ($eligibility === EligibilityStatusEnum::ELIGIBLE
            && $profile->membership_status === MembershipStatusEnum::APPROVED) {
            return [
                'isEligible' => true,
                'label' => 'Eligible',
                'message' => 'You meet the current requirements for bereavement support.',
            ];
        }

        return match ($profile->membership_status) {
            MembershipStatusEnum::PENDING_APPROVAL => [
                'isEligible' => false,
                'label' => 'Pending approval',
                'message' => 'Pay the membership fee and wait for administrative approval. A membership number is assigned after approval.',
            ],
            MembershipStatusEnum::REJECTED => [
                'isEligible' => false,
                'label' => 'Not eligible',
                'message' => 'Your application was not approved. Contact SNN if you need support.',
            ],
            MembershipStatusEnum::REMOVED, MembershipStatusEnum::TERMINATED => [
                'isEligible' => false,
                'label' => 'Not eligible',
                'message' => 'Your membership is no longer active. Check the reapplication date below if available.',
            ],
            MembershipStatusEnum::SUSPENDED => [
                'isEligible' => false,
                'label' => 'Suspended',
                'message' => $profile->suspension_reason === AnnualFeeService::REASON_OVERDUE_FEE
                    ? 'Pay the overdue annual membership fee to restore good standing.'
                    : 'Resolve outstanding contributions to restore good standing.',
            ],
            default => match ($eligibility) {
                EligibilityStatusEnum::PROBATIONARY => [
                    'isEligible' => false,
                    'label' => 'Probationary',
                    'message' => 'Complete the 90-day probation (from your approval date) and all required contributions to become eligible.',
                ],
                EligibilityStatusEnum::NOT_ELIGIBLE => [
                    'isEligible' => false,
                    'label' => 'Not eligible',
                    'message' => $profile->eligibility_status === EligibilityStatusEnum::ELIGIBLE
                        ? 'You have a contribution past its deadline. Pay it to be eligible again.'
                        : 'You are not currently eligible for bereavement support.',
                ],
                default => [
                    'isEligible' => false,
                    'label' => 'In progress',
                    'message' => 'Continue meeting membership requirements to become eligible.',
                ],
            },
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
