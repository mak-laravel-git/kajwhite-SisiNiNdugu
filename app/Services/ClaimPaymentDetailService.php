<?php

namespace App\Services;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\ClaimStatusEnum;
use App\Models\AdminActivity;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\ClaimPaymentDetail;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\ClaimPaymentDetailsVerifiedNotification;
use App\Support\AdminNotifier;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

/**
 * The only place the family's Zelle details are written or handed out. Who may
 * see them: admins, the member who filed the claim, and members who still owe
 * the direct-to-family campaign (after an admin has verified the details).
 */
class ClaimPaymentDetailService
{
    /** @var list<CampaignObligationStatusEnum> */
    private const PAYER_STATUSES = [
        CampaignObligationStatusEnum::Unpaid,
        CampaignObligationStatusEnum::Submitted,
        CampaignObligationStatusEnum::Rejected,
        CampaignObligationStatusEnum::Overdue,
    ];

    /**
     * Create or replace a claim's details. Any change needs verifying again.
     *
     * @param  array<string, mixed>  $data  the validated zelle* fields
     */
    public function save(Claim $claim, array $data, ?UploadedFile $qr): ClaimPaymentDetail
    {
        $detail = $claim->paymentDetail()->firstOrNew();
        $previousQr = $detail->qr_path;
        $storedQr = $qr?->store("claims/{$claim->id}/zelle", ClaimPaymentDetail::DISK);

        try {
            $detail->fill([
                'account_holder_name' => $data['zelleHolderName'],
                'zelle_contact' => $data['zelleContact'],
                'bank_name' => $data['zelleBankName'] ?? null,
                'relationship' => $data['zelleRelationship'] ?? null,
                'note' => $data['zelleNote'] ?? null,
                'verified_by' => null,
                'verified_at' => null,
            ]);

            if ($qr !== null) {
                $detail->fill(['qr_path' => $storedQr, 'qr_original_name' => $qr->getClientOriginalName()]);
            }

            $detail->save();
        } catch (Throwable $e) {
            if ($storedQr !== null) {
                Storage::disk(ClaimPaymentDetail::DISK)->delete($storedQr);
            }

            throw $e;
        }

        if ($storedQr !== null && $previousQr !== null) {
            DB::afterCommit(fn () => Storage::disk(ClaimPaymentDetail::DISK)->delete($previousQr));
        }

        return $detail;
    }

    /**
     * The claimant may correct the details until an admin has verified them.
     */
    public function canMemberEdit(Claim $claim): bool
    {
        return $claim->status !== ClaimStatusEnum::REJECTED
            && ! $claim->paymentDetail()->whereNotNull('verified_at')->exists();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateByMember(Claim $claim, array $data, ?UploadedFile $qr): bool
    {
        return DB::transaction(function () use ($claim, $data, $qr): bool {
            $locked = Claim::query()->whereKey($claim->getKey())->lockForUpdate()->firstOrFail();

            if (! $this->canMemberEdit($locked)) {
                return false;
            }

            $this->save($locked, $data, $qr);

            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::CLAIM_PAYMENT_DETAILS,
                $locked->memberProfile->user->name,
                route('admin.claims.show', $locked, false),
            ));

            return true;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateByAdmin(Claim $claim, User $admin, array $data, ?UploadedFile $qr): void
    {
        DB::transaction(function () use ($claim, $admin, $data, $qr): void {
            $locked = Claim::query()->whereKey($claim->getKey())->lockForUpdate()->firstOrFail();

            $this->save($locked, $data, $qr);
            $this->record($admin, 'Updated claim Zelle details', $locked);
        });
    }

    /**
     * Returns false when there is nothing to verify, or the details changed
     * after the admin opened the page.
     */
    public function verify(Claim $claim, User $admin, string $fingerprint): bool
    {
        return DB::transaction(function () use ($claim, $admin, $fingerprint): bool {
            $locked = Claim::query()->whereKey($claim->getKey())->lockForUpdate()->firstOrFail();
            $detail = $locked->paymentDetail()->first();

            if ($detail === null || $detail->isVerified() || ! hash_equals($detail->fingerprint(), $fingerprint)) {
                return false;
            }

            $detail->update(['verified_by' => $admin->id, 'verified_at' => now()]);
            $this->record($admin, 'Verified claim Zelle details', $locked);

            $locked->memberProfile->user->notify(
                new ClaimPaymentDetailsVerifiedNotification($locked->id, $locked->reference),
            );

            return true;
        });
    }

    /**
     * The details this obligation's member may see right now, or null.
     */
    public function forPayer(CampaignObligation $obligation): ?ClaimPaymentDetail
    {
        $campaign = $obligation->campaign;

        if (! in_array($obligation->status, self::PAYER_STATUSES, true)
            || $campaign === null
            || $campaign->status !== CampaignStatusEnum::Published
            || $campaign->collection_method !== CampaignCollectionMethodEnum::DirectFamily
            || $campaign->claim_id === null) {
            return null;
        }

        return ClaimPaymentDetail::query()
            ->where('claim_id', $campaign->claim_id)
            ->whereNotNull('verified_at')
            ->first();
    }

    /**
     * For admin and claimant pages.
     *
     * @return array{accountHolderName: string, zelleContact: string, bankName: string|null, relationship: string|null, note: string|null, qrUrl: string|null, verified: bool, verifiedAt: string|null, fingerprint: string}
     */
    public function present(ClaimPaymentDetail $detail, string $qrUrl): array
    {
        return [
            'accountHolderName' => $detail->account_holder_name,
            'zelleContact' => $detail->zelle_contact,
            'bankName' => $detail->bank_name,
            'relationship' => $detail->relationship,
            'note' => $detail->note,
            'qrUrl' => $detail->qr_path === null ? null : $qrUrl.'?v='.substr($detail->fingerprint(), 0, 8),
            'verified' => $detail->isVerified(),
            'verifiedAt' => $detail->verified_at?->toIso8601String(),
            'fingerprint' => $detail->fingerprint(),
        ];
    }

    public function qrResponse(?ClaimPaymentDetail $detail): StreamedResponse
    {
        abort_if($detail?->qr_path === null, 404);

        return Storage::disk(ClaimPaymentDetail::DISK)->response(
            $detail->qr_path,
            $detail->qr_original_name,
            ['Cache-Control' => 'private, no-store'],
        );
    }

    private function record(User $admin, string $action, Claim $claim): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => $claim->reference,
        ]);
    }
}
