<?php

namespace App\Services;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignObligationStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationReview;
use App\Models\CampaignObligationSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\FamilyPaymentSubmittedNotification;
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
     *     payment: array{destination: string|null, recipientName: string|null, handle: string|null, instructions: string|null, pending: bool, bankName: string|null, note: string|null, qrUrl: string|null},
     *     submission: array{paidAt: string|null, reference: string|null, originalName: string|null, submittedAt: string|null}|null,
     *     canSubmit: bool,
     *     receiptId: string|null,
     *     reviewedBy: string|null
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
            'payment' => $this->paymentInstructions($obligation->campaign, $obligation),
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
            'reviewedBy' => $this->reviewedByForPayer($obligation),
        ];
    }

    /** "Verified by ..." as the paying member sees it: admins are not named. */
    private function reviewedByForPayer(CampaignObligation $obligation): ?string
    {
        if (! in_array($obligation->status, [CampaignObligationStatusEnum::Paid, CampaignObligationStatusEnum::Rejected], true)) {
            return null;
        }

        $history = $obligation->reviewHistory();
        $review = end($history);

        if ($review === false) {
            return null;
        }

        $who = $review['role'] === CampaignObligationReview::ROLE_FAMILY ? "{$review['name']} (family)" : 'SNN Admin';

        return ucfirst($review['action'])." by {$who}";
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

            $this->notifyFamily($profile, $obligation);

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

    /** For a direct-to-family campaign the claimant can confirm the money arrived. */
    private function notifyFamily(MemberProfile $payer, CampaignObligation $obligation): void
    {
        $campaign = $obligation->campaign;
        $claim = $campaign?->claim;

        if ($claim === null
            || $campaign->collection_method !== CampaignCollectionMethodEnum::DirectFamily
            || $claim->member_profile_id === $payer->id) {
            return;
        }

        $claim->memberProfile->user->notify(new FamilyPaymentSubmittedNotification(
            $payer->user->name,
            route('member.claims.payments.show', [$claim, $obligation], false),
        ));
    }

    /** @return bool false when the payment is no longer the one being looked at */
    public function verifyByFamily(CampaignObligation $obligation, User $member, int $submissionId): bool
    {
        return $this->verify($obligation, $member, CampaignObligationReview::ROLE_FAMILY, $submissionId);
    }

    /** @return bool false when the payment is no longer the one being looked at */
    public function rejectByFamily(CampaignObligation $obligation, User $member, string $reason, int $submissionId): bool
    {
        return $this->reject($obligation, $member, $reason, CampaignObligationReview::ROLE_FAMILY, $submissionId);
    }

    /**
     * @param  int|null  $submissionId  when given, only that submission is verified
     */
    public function verify(
        CampaignObligation $obligation,
        User $reviewer,
        string $role = CampaignObligationReview::ROLE_ADMIN,
        ?int $submissionId = null,
    ): bool {
        return (bool) DB::transaction(function () use ($obligation, $reviewer, $role, $submissionId): bool {
            $locked = CampaignObligation::query()
                ->whereKey($obligation->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || $locked->status !== CampaignObligationStatusEnum::Submitted) {
                return false;
            }

            $submission = $locked->latestActiveSubmission();

            if ($submission === null) {
                throw ValidationException::withMessages([
                    'contribution' => 'No payment submission is available to verify.',
                ]);
            }

            if ($submissionId !== null && $submission->id !== $submissionId) {
                return false;
            }

            $verifiedAt = now();

            $locked->update([
                'status' => CampaignObligationStatusEnum::Paid,
                'verified_by' => $reviewer->id,
                'verified_at' => $verifiedAt,
                'rejection_reason' => null,
            ]);

            $this->recordReview($locked, $reviewer, $role, CampaignObligationReview::ACTION_VERIFIED, $submission->id);

            $fresh = $locked->fresh(['campaign', 'submissions', 'memberProfile.user']);
            $this->receipts->createForCampaignObligation($fresh, $reviewer);

            $this->applyPaymentToMembership($fresh, $reviewer, $verifiedAt);

            $fresh->memberProfile->user->notify(new PaymentVerifiedNotification(
                $fresh->amount_due_cents,
                route('member.contributions.show', $fresh),
                $fresh->campaign?->title ?? 'a bereavement campaign',
            ));

            if ($role === CampaignObligationReview::ROLE_ADMIN) {
                AdminActivity::create([
                    'admin_id' => $reviewer->id,
                    'action' => 'Verified campaign contribution',
                    'target' => $fresh->memberProfile->user->name,
                ]);
            }

            return true;
        });
    }

    /**
     * A payment is late when the date the member paid is after the campaign
     * deadline, however long verification takes. A late payment restarts
     * probation from that date. A suspension is lifted only once nothing else
     * is outstanding.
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
            app(MembershipProbationService::class)->restart($profile, $admin, $paidOn, 'late_contribution_verified');
        }

        // Stays suspended while anything else is outstanding.
        app(MembershipReinstatementService::class)
            ->reinstateIfSettled($profile, $admin, 'contribution_verified');
    }

    public function reject(
        CampaignObligation $obligation,
        User $reviewer,
        string $reason,
        string $role = CampaignObligationReview::ROLE_ADMIN,
        ?int $submissionId = null,
    ): bool {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A rejection reason is required.',
            ]);
        }

        return (bool) DB::transaction(function () use ($obligation, $reviewer, $reason, $role, $submissionId): bool {
            $locked = CampaignObligation::query()
                ->whereKey($obligation->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || $locked->status !== CampaignObligationStatusEnum::Submitted) {
                return false;
            }

            $latestId = $locked->latestActiveSubmission()?->id;

            if ($submissionId !== null && $latestId !== $submissionId) {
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

            $this->recordReview($locked, $reviewer, $role, CampaignObligationReview::ACTION_REJECTED, $latestId, $reason);

            $locked->loadMissing('memberProfile.user');

            if ($role === CampaignObligationReview::ROLE_ADMIN) {
                AdminActivity::create([
                    'admin_id' => $reviewer->id,
                    'action' => 'Rejected campaign contribution',
                    'target' => $locked->memberProfile->user->name,
                ]);
            }

            $locked->memberProfile->user->notify(new PaymentRejectedNotification(
                $submittedCents,
                route('member.contributions.show', $locked),
                $locked->campaign->title,
            ));

            return true;
        });
    }

    private function recordReview(
        CampaignObligation $obligation,
        User $reviewer,
        string $role,
        string $action,
        ?int $submissionId,
        ?string $reason = null,
    ): void {
        $obligation->reviews()->create([
            'submission_id' => $submissionId,
            'reviewer_id' => $reviewer->id,
            'reviewer_role' => $role,
            'action' => $action,
            'reason' => $reason,
        ]);
    }

    public function downloadProof(CampaignObligationSubmission $submission): string
    {
        return Storage::disk(CampaignObligationSubmission::DISK)->path($submission->proof_path);
    }

    /**
     * Where to send money. A direct-to-family campaign never shows SNN's own
     * Zelle account, and only shows the family's to a member who still owes it.
     *
     * @return array{destination: string|null, recipientName: string|null, handle: string|null, instructions: string|null, pending: bool, bankName: string|null, note: string|null, qrUrl: string|null}
     */
    public function paymentInstructions(?Campaign $campaign, ?CampaignObligation $obligation = null): array
    {
        $destination = filled($campaign?->authorized_destination)
            ? trim((string) $campaign->authorized_destination)
            : null;

        if ($campaign?->collection_method === CampaignCollectionMethodEnum::DirectFamily) {
            return $this->familyInstructions($destination, $obligation);
        }

        $settings = app(SettingsService::class);
        ['recipientName' => $name, 'handle' => $handle, 'instructions' => $instructions, 'bankName' => $bankName] = $settings->zelle();
        $qrUrl = $settings->zelleQrUrl('member.payments.snn-qr');

        $payment = [
            'destination' => $destination,
            'recipientName' => is_string($name) && $name !== '' ? $name : null,
            'handle' => is_string($handle) && $handle !== '' ? $handle : null,
            'instructions' => $destination,
            'pending' => false,
            'bankName' => $bankName,
            'note' => null,
            'qrUrl' => $qrUrl,
        ];

        if ($destination !== null) {
            return $payment;
        }

        $pending = blank($name) && blank($handle) && $qrUrl === null;

        return [
            ...$payment,
            'instructions' => is_string($instructions) && $instructions !== ''
                ? $instructions
                : ($pending
                    ? 'Authorized Zelle payment instructions are not published yet. Contact SNN admin for payment details, then submit your confirmation here.'
                    : null),
            'pending' => $pending,
        ];
    }

    /**
     * @return array{destination: string|null, recipientName: string|null, handle: string|null, instructions: string|null, pending: bool, bankName: string|null, note: string|null, qrUrl: string|null}
     */
    private function familyInstructions(?string $destination, ?CampaignObligation $obligation): array
    {
        $detail = $obligation === null ? null : app(ClaimPaymentDetailService::class)->forPayer($obligation);

        if ($obligation === null || $detail === null) {
            return [
                'destination' => null,
                'recipientName' => null,
                'handle' => null,
                'instructions' => "The family's payment details are not available here. Contact SNN admin if you still need to pay.",
                'pending' => true,
                'bankName' => null,
                'note' => null,
                'qrUrl' => null,
            ];
        }

        return [
            'destination' => $destination,
            'recipientName' => $detail->account_holder_name,
            'handle' => $detail->zelle_contact,
            'instructions' => null,
            'pending' => false,
            'bankName' => $detail->bank_name,
            'note' => $detail->note,
            'qrUrl' => $detail->qr_path === null ? null : route('member.contributions.zelle-qr', $obligation, false),
        ];
    }
}
