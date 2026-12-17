<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\MembershipPeriod;
use App\Models\User;
use App\Notifications\MembershipStatusNotification;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Bringing back a member who was removed for not paying the annual fee. Only an
 * admin can do it, once the old fee and the current year's fee are paid. The
 * years in between are not charged.
 */
class MembershipRestoreService
{
    public function __construct(
        private JoiningFeeService $fees,
        private SettingsService $settings,
        private MembershipReinstatementService $reinstatement,
        private MembershipProbationService $probation,
    ) {}

    public function isRestorable(MemberProfile $profile): bool
    {
        return $profile->membership_status === MembershipStatusEnum::TERMINATED
            && $profile->removal_reason === AnnualFeeService::REASON_UNPAID_REMOVAL;
    }

    /**
     * What the admin has to collect, or null when this member cannot be restored.
     *
     * @return array{fees: list<array{label: string, amountCents: int}>, totalCents: int, hasUnpaidContributions: bool}|null
     */
    public function preview(MemberProfile $profile): ?array
    {
        if (! $this->isRestorable($profile)) {
            return null;
        }

        $fees = $this->owedFees($profile)
            ->map(fn (JoiningFeeObligation $fee): array => ['label' => $fee->label(), 'amountCents' => $fee->amount_cents])
            ->all();

        $current = $this->currentYearDueDate($profile);

        if ($current !== null) {
            $fees[] = [
                'label' => 'Annual Membership Fee '.$current->year,
                'amountCents' => $this->settings->membershipFeeCents(),
            ];
        }

        return [
            'fees' => array_values($fees),
            'totalCents' => array_sum(array_column($fees, 'amountCents')),
            'hasUnpaidContributions' => $this->reinstatement->hasUnpaidContributions($profile),
        ];
    }

    /**
     * @throws ValidationException
     */
    public function restore(
        MemberProfile $profile,
        User $admin,
        string $reference,
        string $paidAt,
        ?UploadedFile $proof = null,
    ): void {
        DB::transaction(function () use ($profile, $admin, $reference, $paidAt, $proof): void {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->firstOrFail();

            if (! $this->isRestorable($locked)) {
                throw ValidationException::withMessages(['restore' => 'This member cannot be restored.']);
            }

            if ($this->reinstatement->hasUnpaidContributions($locked)) {
                throw ValidationException::withMessages([
                    'restore' => 'Record and verify the outstanding campaign contributions first.',
                ]);
            }

            if ($locked->feeObligations()->where('status', JoiningFeeStatusEnum::SUBMITTED)->exists()) {
                throw ValidationException::withMessages([
                    'restore' => 'Verify or reject the fee payment that is waiting first.',
                ]);
            }

            $current = $this->currentYearDueDate($locked);
            $owed = $this->owedFees($locked);

            if ($current !== null) {
                $owed->push(JoiningFeeObligation::create([
                    'member_profile_id' => $locked->id,
                    'type' => JoiningFeeObligation::TYPE_ANNUAL,
                    'amount_cents' => $this->settings->membershipFeeCents(),
                    'status' => JoiningFeeStatusEnum::UNPAID,
                    'due_date' => $current,
                ]));
            }

            foreach ($owed as $fee) {
                $this->fees->recordByAdmin($fee, $admin, $reference, $paidAt, $proof);
            }

            // Paying after removal is a late payment, so probation starts again.
            $locked->update([
                'membership_status' => MembershipStatusEnum::APPROVED,
                'eligibility_status' => EligibilityStatusEnum::PROBATIONARY,
                ...$this->probation->period(Date::parse($paidAt)),
                'suspended_at' => null,
                'suspension_reason' => null,
                'removed_at' => null,
                'removal_reason' => null,
                'reviewed_by' => $admin->id,
                // Coming back is a new joining date; the old one stays in the history.
                'approved_at' => now(),
            ]);

            app(MembershipPeriodService::class)->open($locked, MembershipPeriod::SOURCE_RESTORED, $paidAt);

            $this->probation->record($locked, MembershipEvent::TYPE_REINSTATED, $admin, 'restored_after_fee_removal');

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Restored removed member',
                'target' => $locked->user->name,
            ]);

            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REINSTATED));
        });
    }

    /**
     * @return Collection<int, JoiningFeeObligation>
     */
    private function owedFees(MemberProfile $profile)
    {
        return $profile->feeObligations()->owed()->orderBy('id')->get();
    }

    /**
     * The due date of this year's fee, or null when an owed one already is it.
     */
    private function currentYearDueDate(MemberProfile $profile): ?CarbonInterface
    {
        $latest = $profile->feeObligations()->whereNotNull('due_date')->orderByDesc('due_date')->first();

        if ($latest === null) {
            return null;
        }

        $today = Date::today();
        $due = $latest->due_date->copy()->addYearsNoOverflow($today->year - $latest->due_date->year);

        // A January fee pays for that calendar year. An anniversary fee pays for
        // the twelve months after it, so before this year's date last year's applies.
        if ($due->month !== 1 && $due->gt($today)) {
            $due = $due->subYearNoOverflow();
        }

        return $due->gt($latest->due_date) ? $due : null;
    }
}
