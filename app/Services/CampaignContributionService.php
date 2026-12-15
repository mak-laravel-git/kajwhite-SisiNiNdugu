<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\MembershipStatusNotification;
use App\Notifications\PaymentRejectedNotification;
use App\Notifications\PaymentVerifiedNotification;
use App\Support\AdminNotifier;
use Carbon\CarbonInterface;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class CampaignContributionService
{
    public function __construct(private ReceiptService $receipts) {}

    /**
     * @return array{
     *     id: string,
     *     campaignId: string,
     *     campaignTitle: string,
     *     amountCents: int,
     *     amountDollars: float,
     *     status: string,
     *     dueAt: string|null,
     *     rejectionReason: string|null,
     *     payment: array{destination: string|null, recipientName: string|null, handle: string|null, instructions: string|null, pending: bool},
     *     submission: array{paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null,
     *     canSubmit: bool,
     *     receiptId: string|null
     * }
     */
    public function forObligation(CampaignObligation $obligation): array
    {
        $obligation->loadMissing(['campaign', 'receipt']);
        $submission = $obligation->latestActiveSubmission();

        return [
            'id' => (string) $obligation->id,
            'campaignId' => (string) $obligation->campaign_id,
            'campaignTitle' => $obligation->campaign?->title ?? 'Campaign',
            'amountCents' => $obligation->amount_due_cents,
            'amountDollars' => $obligation->amount_due_cents / 100,
            'status' => $obligation->status->value,
            'dueAt' => $obligation->campaign?->due_at?->toIso8601String(),
            'rejectionReason' => $obligation->rejection_reason,
            'payment' => $this->paymentInstructions($obligation->campaign),
            'submission' => $submission === null ? null : [
                'paidAt' => $submission->paid_at?->toDateString(),
                'reference' => $submission->reference,
                'originalName' => $submission->original_name,
                'submittedAt' => $submission->submitted_at?->toIso8601String(),
            ],
            'canSubmit' => in_array($obligation->status, [
                CampaignObligationStatusEnum::Unpaid,
                CampaignObligationStatusEnum::Rejected,
                CampaignObligationStatusEnum::Submitted,
                CampaignObligationStatusEnum::Overdue,
            ], true),
            'receiptId' => $obligation->receipt?->id !== null
                ? (string) $obligation->receipt->id
                : null,
        ];
    }

    /**
     * @throws ValidationException
     */
    public function submit(
        MemberProfile $profile,
        CampaignObligation $obligation,
        string $reference,
        string $paidAt,
        UploadedFile $proof,
    ): CampaignObligation {
        if ((int) $obligation->member_profile_id !== (int) $profile->id) {
            abort(403);
        }

        if (! in_array($obligation->status, [
            CampaignObligationStatusEnum::Unpaid,
            CampaignObligationStatusEnum::Rejected,
            CampaignObligationStatusEnum::Submitted,
            CampaignObligationStatusEnum::Overdue,
        ], true)) {
            throw ValidationException::withMessages([
                'contribution' => 'This contribution can no longer be updated.',
            ]);
        }

        return DB::transaction(function () use ($profile, $obligation, $reference, $paidAt, $proof): CampaignObligation {
            $obligation->submissions()
                ->where('status', CampaignObligationSubmission::STATUS_SUBMITTED)
                ->update(['status' => CampaignObligationSubmission::STATUS_SUPERSEDED]);

            $submission = $obligation->submissions()->create([
                'amount_cents' => $obligation->amount_due_cents,
                'paid_at' => $paidAt,
                'reference' => $reference,
                'proof_path' => '',
                'original_name' => $proof->getClientOriginalName(),
                'status' => CampaignObligationSubmission::STATUS_SUBMITTED,
                'submitted_at' => now(),
            ]);

            $path = $proof->store(
                "campaign-obligations/{$obligation->id}",
                CampaignObligationSubmission::DISK,
            );
            $submission->update(['proof_path' => $path]);

            $obligation->update([
                'status' => CampaignObligationStatusEnum::Submitted,
                'rejection_reason' => null,
                'verified_by' => null,
                'verified_at' => null,
            ]);

            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::CONTRIBUTION_SUBMITTED,
                $profile->user->name,
                route('admin.payment-verification.show', $obligation, false),
            ));

            return $obligation->fresh(['submissions', 'campaign', 'receipt']);
        });
    }

    /**
     * A payment the admin confirmed outside the portal. It is recorded as a
     * submission and verified at once, so receipts, the late-payment rule and
     * reinstatement behave as for a member's own submission.
     *
     * @return bool false when nothing is owed on this obligation any more
     */
    public function recordByAdmin(
        CampaignObligation $obligation,
        User $admin,
        string $reference,
        string $paidAt,
        ?UploadedFile $proof = null,
        ?string $note = null,
    ): bool {
        return (bool) DB::transaction(function () use ($obligation, $admin, $reference, $paidAt, $proof, $note): bool {
            $locked = CampaignObligation::query()
                ->whereKey($obligation->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || ! in_array($locked->status, CampaignObligation::owedStatuses(), true)) {
                return false;
            }

            $locked->submissions()->create([
                'amount_cents' => $locked->amount_due_cents,
                'paid_at' => $paidAt,
                'reference' => $reference,
                'proof_path' => $proof?->store(
                    "campaign-obligations/{$locked->id}",
                    CampaignObligationSubmission::DISK,
                ),
                'original_name' => $proof?->getClientOriginalName(),
                'note' => $note,
                'status' => CampaignObligationSubmission::STATUS_SUBMITTED,
                'submitted_at' => now(),
            ]);

            $locked->update([
                'status' => CampaignObligationStatusEnum::Submitted,
                'rejection_reason' => null,
            ]);

            return $this->verify($locked, $admin);
        });
    }

    public function verify(CampaignObligation $obligation, User $admin): bool
    {
        return (bool) DB::transaction(function () use ($obligation, $admin): bool {
            $locked = CampaignObligation::query()
                ->whereKey($obligation->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || $locked->status !== CampaignObligationStatusEnum::Submitted) {
                return false;
            }

            if ($locked->latestActiveSubmission() === null) {
                throw ValidationException::withMessages([
                    'contribution' => 'No payment submission is available to verify.',
                ]);
            }

            $verifiedAt = now();

            $locked->update([
                'status' => CampaignObligationStatusEnum::Paid,
                'verified_by' => $admin->id,
                'verified_at' => $verifiedAt,
                'rejection_reason' => null,
            ]);

            $fresh = $locked->fresh(['campaign', 'submissions', 'memberProfile.user']);
            $this->receipts->createForCampaignObligation($fresh, $admin);

            $this->applyPaymentToMembership($fresh, $admin, $verifiedAt);

            $fresh->memberProfile->user->notify(new PaymentVerifiedNotification(
                $fresh->amount_due_cents,
                route('member.contributions.show', $fresh),
                $fresh->campaign?->title ?? 'a bereavement campaign',
            ));

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Verified campaign contribution',
                'target' => $fresh->memberProfile->user->name,
            ]);

            return true;
        });
    }

    /**
     * A payment is late when the date the member paid is after the campaign
     * deadline, however long verification takes. A late payment restarts
     * probation from that date and lifts a suspension. An on-time payment only
     * lifts a suspension once nothing else is past the grace period.
     */
    private function applyPaymentToMembership(
        CampaignObligation $obligation,
        User $admin,
        CarbonInterface $verifiedAt,
    ): void {
        $profile = $obligation->memberProfile;

        if ($profile === null || ! in_array($profile->membership_status, [
            MembershipStatusEnum::APPROVED,
            MembershipStatusEnum::SUSPENDED,
        ], true)) {
            return;
        }

        $paidOn = ($obligation->latestActiveSubmission()?->paid_at ?? $verifiedAt)->copy()->startOfDay();
        $dueAt = $obligation->campaign?->due_at;

        if ($dueAt !== null && $paidOn->gt($dueAt->copy()->startOfDay())) {
            $this->restartProbation($profile, $admin, $paidOn);

            return;
        }

        if ($profile->membership_status === MembershipStatusEnum::SUSPENDED) {
            $this->reinstate($profile, $admin);
        }
    }

    private function restartProbation(MemberProfile $profile, User $admin, CarbonInterface $paidOn): void
    {
        // Verifying an older payment must never shorten a newer probation.
        $current = $profile->probation_start_date;
        $start = $current !== null && $current->gt($paidOn) ? $current->copy() : $paidOn->copy();

        $wasSuspended = $profile->membership_status === MembershipStatusEnum::SUSPENDED;

        $profile->update([
            'membership_status' => MembershipStatusEnum::APPROVED,
            'eligibility_status' => EligibilityStatusEnum::PROBATIONARY,
            'probation_start_date' => $start,
            'probation_end_date' => $start->copy()->addDays(MemberProfile::probationDays()),
            'suspended_at' => null,
            'suspension_reason' => null,
        ]);

        $this->recordEvent($profile, $admin, MembershipEvent::TYPE_PROBATION_RESTARTED, 'late_contribution_verified');
        $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::PROBATION_RESTARTED));

        if ($wasSuspended) {
            $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REINSTATED));
        }
    }

    private function reinstate(MemberProfile $profile, User $admin): void
    {
        $cutoff = now()->subDays(MemberProfile::suspensionGraceDays());

        if ($profile->campaignObligations()->pastDue($cutoff)->exists()) {
            return;
        }

        $profile->update([
            'membership_status' => MembershipStatusEnum::APPROVED,
            // Members added from before this system never had a probation.
            'eligibility_status' => $profile->probation_end_date === null
                ? EligibilityStatusEnum::ELIGIBLE
                : EligibilityStatusEnum::PROBATIONARY,
            'suspended_at' => null,
            'suspension_reason' => null,
        ]);

        $this->recordEvent($profile, $admin, MembershipEvent::TYPE_REINSTATED, 'on_time_contribution_verified');
        $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REINSTATED));
    }

    private function recordEvent(MemberProfile $profile, User $admin, string $type, string $reason): void
    {
        MembershipEvent::create([
            'member_profile_id' => $profile->id,
            'type' => $type,
            'actor_id' => $admin->id,
            'reason' => $reason,
            'note' => null,
            'reapply_after' => null,
        ]);
    }

    public function reject(CampaignObligation $obligation, User $admin, string $reason): bool
    {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A rejection reason is required.',
            ]);
        }

        return (bool) DB::transaction(function () use ($obligation, $admin, $reason): bool {
            $locked = CampaignObligation::query()
                ->whereKey($obligation->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || $locked->status !== CampaignObligationStatusEnum::Submitted) {
                return false;
            }

            $submittedCents = $locked->amount_due_cents;

            // A payment that was not accepted is owed at the campaign's current amount.
            $locked->update([
                'amount_due_cents' => $locked->campaign->amount_per_member_cents,
                'status' => CampaignObligationStatusEnum::Rejected,
                'rejection_reason' => $reason,
                'verified_by' => null,
                'verified_at' => null,
            ]);

            $locked->loadMissing('memberProfile.user');
            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Rejected campaign contribution',
                'target' => $locked->memberProfile->user->name,
            ]);

            $locked->memberProfile->user->notify(new PaymentRejectedNotification(
                $submittedCents,
                route('member.contributions.show', $locked),
                $locked->campaign->title,
            ));

            return true;
        });
    }

    public function downloadProof(CampaignObligationSubmission $submission): string
    {
        return Storage::disk(CampaignObligationSubmission::DISK)->path($submission->proof_path);
    }

    /**
     * @return array{destination: string|null, recipientName: string|null, handle: string|null, instructions: string|null, pending: bool}
     */
    public function paymentInstructions(?Campaign $campaign): array
    {
        $destination = filled($campaign?->authorized_destination)
            ? trim((string) $campaign->authorized_destination)
            : null;

        ['recipientName' => $name, 'handle' => $handle, 'instructions' => $instructions] = app(SettingsService::class)->zelle();

        if ($destination !== null) {
            return [
                'destination' => $destination,
                'recipientName' => is_string($name) && $name !== '' ? $name : null,
                'handle' => is_string($handle) && $handle !== '' ? $handle : null,
                'instructions' => $destination,
                'pending' => false,
            ];
        }

        $pending = blank($name) && blank($handle);

        return [
            'destination' => null,
            'recipientName' => is_string($name) && $name !== '' ? $name : null,
            'handle' => is_string($handle) && $handle !== '' ? $handle : null,
            'instructions' => is_string($instructions) && $instructions !== ''
                ? $instructions
                : ($pending
                    ? 'Authorized Zelle payment instructions are not published yet. Contact SNN admin for payment details, then submit your confirmation here.'
                    : null),
            'pending' => $pending,
        ];
    }
}
