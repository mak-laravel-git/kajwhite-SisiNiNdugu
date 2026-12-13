<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Models\MemberProfile;
use App\Models\User;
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

        return DB::transaction(function () use ($obligation, $reference, $paidAt, $proof): CampaignObligation {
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

            return $obligation->fresh(['submissions', 'campaign', 'receipt']);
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

            $locked->update([
                'status' => CampaignObligationStatusEnum::Paid,
                'verified_by' => $admin->id,
                'verified_at' => now(),
                'rejection_reason' => null,
            ]);

            $this->receipts->createForCampaignObligation($locked->fresh(['campaign', 'submissions']), $admin);

            $locked->loadMissing('memberProfile.user');
            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Verified campaign contribution',
                'target' => $locked->memberProfile->user->name,
            ]);

            return true;
        });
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

            $locked->update([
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

        $name = config('snn.zelle.recipient_name');
        $handle = config('snn.zelle.handle');
        $instructions = config('snn.zelle.instructions');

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
