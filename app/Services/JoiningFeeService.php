<?php

namespace App\Services;

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\PaymentRejectedNotification;
use App\Notifications\PaymentVerifiedNotification;
use App\Support\AdminNotifier;
use Carbon\CarbonInterface;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class JoiningFeeService
{
    public function __construct(private ReceiptService $receipts) {}

    /**
     * Create the unpaid fee for a new applicant, at today's amount.
     */
    public function createUnpaid(MemberProfile $profile): JoiningFeeObligation
    {
        return JoiningFeeObligation::create([
            'member_profile_id' => $profile->id,
            'type' => JoiningFeeObligation::TYPE_ANNUAL,
            'amount_cents' => app(SettingsService::class)->membershipFeeCents(),
            'status' => JoiningFeeStatusEnum::UNPAID,
        ]);
    }

    /**
     * Page payload for /member/joining-fee.
     *
     * @return array{
     *     hasObligation: bool,
     *     label: string,
     *     dueDate: string|null,
     *     history: list<array{id: string, label: string, amountCents: int, status: string, dueDate: string|null, verifiedAt: string|null}>,
     *     amountCents: int,
     *     amountDollars: float,
     *     status: string|null,
     *     rejectionReason: string|null,
     *     zelle: array{recipientName: string|null, handle: string|null, bankName: string|null, qrUrl: string|null, instructions: string|null, pending: bool},
     *     submission: array{paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null,
     *     canSubmit: bool
     * }
     */
    public function forMember(?MemberProfile $profile): array
    {
        $obligation = $profile?->joiningFeeObligation;
        $submission = $obligation?->latestActiveSubmission();
        $zelle = $this->zelleInstructions();
        $amountCents = $obligation?->amount_cents ?? app(SettingsService::class)->membershipFeeCents();

        return [
            'hasObligation' => $obligation !== null,
            'isOverdue' => $obligation?->isPastDue() ?? false,
            'label' => $obligation?->label() ?? 'Annual Membership Fee',
            'dueDate' => $obligation?->due_date?->toDateString(),
            'history' => $profile === null ? [] : $profile->feeObligations()
                ->latest('id')
                ->get()
                ->map(fn (JoiningFeeObligation $fee): array => [
                    'id' => (string) $fee->id,
                    'label' => $fee->label(),
                    'amountCents' => $fee->amount_cents,
                    'status' => $fee->status->value,
                    'isOverdue' => $fee->isPastDue(),
                    'dueDate' => $fee->due_date?->toDateString(),
                    'verifiedAt' => $fee->verified_at?->toIso8601String(),
                ])
                ->all(),
            'amountCents' => $amountCents,
            'amountDollars' => $amountCents / 100,
            'status' => $obligation?->status->value,
            'rejectionReason' => $obligation?->rejection_reason,
            'zelle' => $zelle,
            'submission' => $submission === null ? null : [
                'paidAt' => $submission->paid_at?->toDateString(),
                'reference' => $submission->reference,
                'originalName' => $submission->original_name,
                'submittedAt' => $submission->submitted_at?->toIso8601String(),
            ],
            'canSubmit' => $obligation !== null && in_array(
                $obligation->status,
                [JoiningFeeStatusEnum::UNPAID, JoiningFeeStatusEnum::REJECTED, JoiningFeeStatusEnum::SUBMITTED],
                true,
            ),
        ];
    }

    /**
     * Member submits Zelle payment confirmation (PDF/JPEG).
     *
     * @throws ValidationException
     */
    public function submit(MemberProfile $profile, string $reference, string $paidAt, UploadedFile $proof): JoiningFeeObligation
    {
        $obligation = $profile->joiningFeeObligation;

        if ($obligation === null) {
            throw ValidationException::withMessages([
                'joiningFee' => 'No membership fee is due on this account.',
            ]);
        }

        if (! in_array($obligation->status, [
            JoiningFeeStatusEnum::UNPAID,
            JoiningFeeStatusEnum::REJECTED,
            JoiningFeeStatusEnum::SUBMITTED,
        ], true)) {
            throw ValidationException::withMessages([
                'joiningFee' => 'This membership fee can no longer be updated.',
            ]);
        }

        return DB::transaction(function () use ($obligation, $reference, $paidAt, $proof): JoiningFeeObligation {
            $obligation->submissions()
                ->where('status', JoiningFeeSubmission::STATUS_SUBMITTED)
                ->update(['status' => JoiningFeeSubmission::STATUS_SUPERSEDED]);

            $submission = $obligation->submissions()->create([
                'amount_cents' => $obligation->amount_cents,
                'paid_at' => $paidAt,
                'reference' => $reference,
                'proof_path' => '',
                'original_name' => $proof->getClientOriginalName(),
                'status' => JoiningFeeSubmission::STATUS_SUBMITTED,
                'submitted_at' => now(),
            ]);

            $path = $proof->store("joining-fees/{$obligation->id}", JoiningFeeSubmission::DISK);
            $submission->update(['proof_path' => $path]);

            $obligation->update([
                'status' => JoiningFeeStatusEnum::SUBMITTED,
                'rejection_reason' => null,
            ]);

            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::JOINING_FEE_SUBMITTED,
                $obligation->memberProfile->user->name,
                route('admin.joining-fees.show', $obligation, false),
            ));

            return $obligation->fresh(['submissions']);
        });
    }

    /**
     * A payment the admin confirmed outside the portal. It is recorded as a
     * submission and verified at once, so the receipt and reinstatement behave
     * as for a member's own submission.
     *
     * @return bool false when nothing is owed on this fee any more
     */
    public function recordByAdmin(
        JoiningFeeObligation $obligation,
        User $admin,
        string $reference,
        string $paidAt,
        ?UploadedFile $proof = null,
    ): bool {
        return DB::transaction(function () use ($obligation, $admin, $reference, $paidAt, $proof): bool {
            $locked = JoiningFeeObligation::query()->whereKey($obligation->getKey())->lockForUpdate()->first();

            if ($locked === null || ! in_array($locked->status, [JoiningFeeStatusEnum::UNPAID, JoiningFeeStatusEnum::REJECTED], true)) {
                return false;
            }

            $locked->submissions()->create([
                'amount_cents' => $locked->amount_cents,
                'paid_at' => $paidAt,
                'reference' => $reference,
                'proof_path' => $proof?->store("joining-fees/{$locked->id}", JoiningFeeSubmission::DISK) ?: '',
                'original_name' => $proof?->getClientOriginalName() ?? '',
                'status' => JoiningFeeSubmission::STATUS_SUBMITTED,
                'submitted_at' => now(),
            ]);

            $locked->update([
                'status' => JoiningFeeStatusEnum::SUBMITTED,
                'rejection_reason' => null,
            ]);

            return $this->verify($locked, $admin);
        });
    }

    /**
     * Admin verifies a submitted membership fee.
     */
    public function verify(JoiningFeeObligation $obligation, User $admin): bool
    {
        return DB::transaction(function () use ($obligation, $admin): bool {
            $locked = JoiningFeeObligation::query()->whereKey($obligation->getKey())->lockForUpdate()->first();

            if ($locked === null || $locked->status !== JoiningFeeStatusEnum::SUBMITTED) {
                return false;
            }

            $submission = $locked->latestActiveSubmission();

            if ($submission === null) {
                throw ValidationException::withMessages([
                    'joiningFee' => 'No payment submission is available to verify.',
                ]);
            }

            $locked->update([
                'status' => JoiningFeeStatusEnum::VERIFIED,
                'verified_by' => $admin->id,
                'verified_at' => now(),
                'rejection_reason' => null,
                'covers_until' => $this->nextDueDateAfter($locked, $submission),
            ]);

            $this->receipts->createForJoiningFee($locked->fresh(['submissions']), $admin);

            $locked->loadMissing('memberProfile.user');
            $locked->memberProfile->user->notify(new PaymentVerifiedNotification(
                $locked->amount_cents,
                route('member.joining-fee'),
            ));

            $this->restartProbationIfLate($locked, $submission, $admin);

            app(MembershipReinstatementService::class)
                ->reinstateIfSettled($locked->memberProfile, $admin, 'annual_fee_verified');

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Verified membership fee',
                'target' => $locked->memberProfile->user->name,
            ]);

            return true;
        });
    }

    /**
     * A fee paid after its due date restarts probation. A first fee has no due
     * date, so it is never late.
     */
    private function restartProbationIfLate(JoiningFeeObligation $fee, JoiningFeeSubmission $submission, User $admin): void
    {
        $profile = $fee->memberProfile;
        $paidOn = $submission->paid_at?->copy()->startOfDay();

        if ($fee->due_date === null || $paidOn === null || ! $paidOn->gt($fee->due_date)
            || ! in_array($profile->membership_status, [MembershipStatusEnum::APPROVED, MembershipStatusEnum::SUSPENDED], true)) {
            return;
        }

        app(MembershipProbationService::class)->restart($profile, $admin, $paidOn, 'late_annual_fee_verified');
    }

    /**
     * Admin rejects a submitted joining fee so the member can resubmit.
     */
    public function reject(JoiningFeeObligation $obligation, User $admin, string $reason): bool
    {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A rejection reason is required.',
            ]);
        }

        return DB::transaction(function () use ($obligation, $admin, $reason): bool {
            $locked = JoiningFeeObligation::query()->whereKey($obligation->getKey())->lockForUpdate()->first();

            if ($locked === null || $locked->status !== JoiningFeeStatusEnum::SUBMITTED) {
                return false;
            }

            $locked->update([
                'status' => JoiningFeeStatusEnum::REJECTED,
                'rejection_reason' => $reason,
                'verified_by' => null,
                'verified_at' => null,
            ]);

            $locked->loadMissing('memberProfile.user');
            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Rejected membership fee',
                'target' => $locked->memberProfile->user->name,
            ]);

            $locked->memberProfile->user->notify(new PaymentRejectedNotification(
                $locked->amount_cents,
                route('member.joining-fee'),
            ));

            return true;
        });
    }

    /**
     * When the following year's fee falls due. A new joiner keeps the month
     * before their anniversary; a yearly fee moves on one year. Old one-time
     * fees return null, which puts the member on the 31 January cycle.
     */
    private function nextDueDateAfter(JoiningFeeObligation $fee, JoiningFeeSubmission $submission): ?CarbonInterface
    {
        if ($fee->type !== JoiningFeeObligation::TYPE_ANNUAL) {
            return null;
        }

        if ($fee->due_date === null) {
            return ($submission->paid_at ?? now())->copy()->addYearNoOverflow()->startOfMonth()->subDay();
        }

        $next = $fee->due_date->copy()->addYearNoOverflow();

        while ($next->lt(today())) {
            $next = $next->addYearNoOverflow();
        }

        return $next;
    }

    public function downloadProof(JoiningFeeSubmission $submission): string
    {
        return Storage::disk(JoiningFeeSubmission::DISK)->path($submission->proof_path);
    }

    /**
     * @return array{recipientName: string|null, handle: string|null, bankName: string|null, qrUrl: string|null, instructions: string|null, pending: bool}
     */
    private function zelleInstructions(): array
    {
        $settings = app(SettingsService::class);
        ['recipientName' => $name, 'handle' => $handle, 'instructions' => $instructions, 'bankName' => $bankName] = $settings->zelle();
        $qrUrl = $settings->zelleQrUrl('member.payments.snn-qr');
        $pending = blank($name) && blank($handle) && $qrUrl === null;

        return [
            'recipientName' => $name ?: null,
            'handle' => $handle ?: null,
            'bankName' => $bankName,
            'qrUrl' => $qrUrl,
            'instructions' => $instructions ?: ($pending
                ? 'Authorized Zelle payment instructions are not published yet. Contact SNN admin for payment details, then submit your confirmation here.'
                : null),
            'pending' => $pending,
        ];
    }
}
