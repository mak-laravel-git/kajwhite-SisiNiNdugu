<?php

namespace App\Services;

use App\Enums\JoiningFeeStatusEnum;
use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\PaymentRejectedNotification;
use App\Notifications\PaymentVerifiedNotification;
use App\Support\AdminNotifier;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class JoiningFeeService
{
    public function __construct(private ReceiptService $receipts) {}

    /**
     * Create the unpaid $20 obligation for a new applicant.
     */
    public function createUnpaid(MemberProfile $profile): JoiningFeeObligation
    {
        return JoiningFeeObligation::create([
            'member_profile_id' => $profile->id,
            'amount_cents' => JoiningFeeObligation::AMOUNT_CENTS,
            'status' => JoiningFeeStatusEnum::UNPAID,
        ]);
    }

    /**
     * Page payload for /member/joining-fee.
     *
     * @return array{
     *     hasObligation: bool,
     *     amountCents: int,
     *     amountDollars: float,
     *     status: string|null,
     *     rejectionReason: string|null,
     *     zelle: array{recipientName: string|null, handle: string|null, instructions: string|null, pending: bool},
     *     submission: array{paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null,
     *     canSubmit: bool
     * }
     */
    public function forMember(?MemberProfile $profile): array
    {
        $obligation = $profile?->joiningFeeObligation;
        $submission = $obligation?->latestActiveSubmission();
        $zelle = $this->zelleInstructions();

        return [
            'hasObligation' => $obligation !== null,
            'amountCents' => $obligation?->amount_cents ?? JoiningFeeObligation::AMOUNT_CENTS,
            'amountDollars' => ($obligation?->amount_cents ?? JoiningFeeObligation::AMOUNT_CENTS) / 100,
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
                'joiningFee' => 'No joining fee obligation exists for this account.',
            ]);
        }

        if (! in_array($obligation->status, [
            JoiningFeeStatusEnum::UNPAID,
            JoiningFeeStatusEnum::REJECTED,
            JoiningFeeStatusEnum::SUBMITTED,
        ], true)) {
            throw ValidationException::withMessages([
                'joiningFee' => 'This joining fee can no longer be updated.',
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
     * Admin verifies a submitted joining fee.
     */
    public function verify(JoiningFeeObligation $obligation, User $admin): bool
    {
        return DB::transaction(function () use ($obligation, $admin): bool {
            $locked = JoiningFeeObligation::query()->whereKey($obligation->getKey())->lockForUpdate()->first();

            if ($locked === null || $locked->status !== JoiningFeeStatusEnum::SUBMITTED) {
                return false;
            }

            if ($locked->latestActiveSubmission() === null) {
                throw ValidationException::withMessages([
                    'joiningFee' => 'No payment submission is available to verify.',
                ]);
            }

            $locked->update([
                'status' => JoiningFeeStatusEnum::VERIFIED,
                'verified_by' => $admin->id,
                'verified_at' => now(),
                'rejection_reason' => null,
            ]);

            $this->receipts->createForJoiningFee($locked->fresh(['submissions']), $admin);

            $locked->loadMissing('memberProfile.user');
            $locked->memberProfile->user->notify(new PaymentVerifiedNotification(
                $locked->amount_cents,
                route('member.joining-fee'),
            ));

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Verified joining fee',
                'target' => $locked->memberProfile->user->name,
            ]);

            return true;
        });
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
                'action' => 'Rejected joining fee',
                'target' => $locked->memberProfile->user->name,
            ]);

            $locked->memberProfile->user->notify(new PaymentRejectedNotification(
                $locked->amount_cents,
                route('member.joining-fee'),
            ));

            return true;
        });
    }

    public function downloadProof(JoiningFeeSubmission $submission): string
    {
        return Storage::disk(JoiningFeeSubmission::DISK)->path($submission->proof_path);
    }

    /**
     * @return array{recipientName: string|null, handle: string|null, instructions: string|null, pending: bool}
     */
    private function zelleInstructions(): array
    {
        ['recipientName' => $name, 'handle' => $handle, 'instructions' => $instructions] = app(SettingsService::class)->zelle();
        $pending = blank($name) && blank($handle);

        return [
            'recipientName' => $name ?: null,
            'handle' => $handle ?: null,
            'instructions' => $instructions ?: ($pending
                ? 'Authorized Zelle payment instructions are not published yet. Contact SNN admin for payment details, then submit your confirmation here.'
                : null),
            'pending' => $pending,
        ];
    }
}
