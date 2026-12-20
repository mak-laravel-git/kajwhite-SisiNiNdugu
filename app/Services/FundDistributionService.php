<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\FeeSettlementEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\FundDistribution;
use App\Models\User;
use App\Notifications\FundDistributionRecordedNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class FundDistributionService
{
    public function feePerContributionCents(): int
    {
        return max(0, (int) config('snn.administrative_fee_cents', 100));
    }

    /**
     * @return array{
     *     verifiedContributionsCount: int,
     *     totalExpectedCents: int,
     *     totalCollectedCents: int,
     *     administrativeFeeCents: int,
     *     distributionAmountCents: int,
     *     feeSettlement: string
     * }
     */
    public function totalsForCampaign(Campaign $campaign, ?FeeSettlementEnum $settlement = null): array
    {
        $settlement ??= FeeSettlementEnum::DeductedFromFunds;

        $paidCount = CampaignObligation::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', CampaignObligationStatusEnum::Paid)
            ->count();

        $obligationCount = CampaignObligation::query()
            ->where('campaign_id', $campaign->id)
            ->count();

        $amountPer = $campaign->amount_per_member_cents;
        $expectedCount = max($obligationCount, (int) $campaign->expected_contributors);
        // Summed from the obligations: the campaign amount may have changed
        // after some members paid.
        $collected = (int) CampaignObligation::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', CampaignObligationStatusEnum::Paid)
            ->sum('amount_due_cents');
        $obligationCents = (int) CampaignObligation::query()
            ->where('campaign_id', $campaign->id)
            ->sum('amount_due_cents');
        $fee = $paidCount * $this->feePerContributionCents();
        $distribution = $settlement === FeeSettlementEnum::DeductedFromFunds
            ? max(0, $collected - $fee)
            : $collected;

        return [
            'verifiedContributionsCount' => $paidCount,
            'totalExpectedCents' => $obligationCents + ($expectedCount - $obligationCount) * $amountPer,
            'totalCollectedCents' => $collected,
            'administrativeFeeCents' => $fee,
            'distributionAmountCents' => $distribution,
            'feeSettlement' => $settlement->value,
        ];
    }

    /**
     * @param  array{
     *     recipientName?: string|null,
     *     recipientRelationship?: string|null,
     *     feeSettlement?: string|null,
     *     paymentReference?: string|null,
     *     distributionDate?: string|null,
     *     adminNotes?: string|null,
     *     recipientVisible?: bool|null,
     *     distributedAmountCents?: int|null
     * }  $input
     */
    public function createFromCampaign(Campaign $campaign, User $admin, array $input = []): FundDistribution
    {
        if ($campaign->fundDistribution()->exists()) {
            throw ValidationException::withMessages([
                'campaignId' => 'A fund distribution already exists for this campaign.',
            ]);
        }

        $campaign->loadMissing('claim');
        $claim = $campaign->claim;

        $settlement = FeeSettlementEnum::tryFrom((string) ($input['feeSettlement'] ?? ''))
            ?? FeeSettlementEnum::DeductedFromFunds;

        $totals = $this->totalsForCampaign($campaign, $settlement);

        $recipientName = trim((string) ($input['recipientName'] ?? $claim?->next_of_kin_name ?? ''));
        if ($recipientName === '') {
            throw ValidationException::withMessages([
                'recipientName' => 'A recipient name is required.',
            ]);
        }

        $relationship = trim((string) ($input['recipientRelationship'] ?? ''));
        if ($relationship === '' && $claim?->relationship !== null) {
            $relationship = $claim->relationship->label();
        }

        $reference = trim((string) ($input['paymentReference'] ?? ''));
        $date = $input['distributionDate'] ?? null;
        $hasPayout = $reference !== '' && filled($date);

        $distributedAmount = array_key_exists('distributedAmountCents', $input) && $input['distributedAmountCents'] !== null
            ? max(0, (int) $input['distributedAmountCents'])
            : ($hasPayout ? $totals['distributionAmountCents'] : 0);

        $status = $hasPayout
            ? FundDistributionStatusEnum::Distributed
            : FundDistributionStatusEnum::ReadyForDistribution;

        return DB::transaction(function () use (
            $campaign,
            $claim,
            $admin,
            $input,
            $totals,
            $settlement,
            $recipientName,
            $relationship,
            $reference,
            $date,
            $distributedAmount,
            $status,
        ): FundDistribution {
            $distribution = FundDistribution::query()->create([
                'campaign_id' => $campaign->id,
                'claim_id' => $claim?->id,
                'recipient_name' => $recipientName,
                'recipient_relationship' => $relationship !== '' ? $relationship : null,
                'recipient_member_profile_id' => $claim?->member_profile_id,
                'collection_method' => $campaign->collection_method,
                'verified_contributions_count' => $totals['verifiedContributionsCount'],
                'total_expected_cents' => $totals['totalExpectedCents'],
                'total_collected_cents' => $totals['totalCollectedCents'],
                'administrative_fee_cents' => $totals['administrativeFeeCents'],
                'distribution_amount_cents' => $totals['distributionAmountCents'],
                'distributed_amount_cents' => $distributedAmount,
                'remaining_balance_cents' => max(0, $totals['distributionAmountCents'] - $distributedAmount),
                'fee_settlement' => $settlement,
                'status' => $status,
                'distribution_date' => $date,
                'payment_reference' => $reference !== '' ? $reference : null,
                'admin_notes' => filled($input['adminNotes'] ?? null) ? trim((string) $input['adminNotes']) : null,
                'recipient_visible' => array_key_exists('recipientVisible', $input)
                    ? (bool) $input['recipientVisible']
                    : true,
                'recorded_by' => $admin->id,
            ]);

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Recorded fund distribution',
                'target' => $campaign->title.' — '.$recipientName,
            ]);

            if ($status === FundDistributionStatusEnum::Distributed) {
                $this->notifyRecipient($distribution);
            }

            return $distribution->fresh(['campaign', 'claim']);
        });
    }

    /**
     * Tell the bereaved member a payout is now visible to them. Silent while
     * the record is hidden, since the member page would answer 403.
     */
    private function notifyRecipient(FundDistribution $distribution): void
    {
        if (! $distribution->recipient_visible) {
            return;
        }

        $distribution->loadMissing(['campaign', 'recipientMemberProfile.user']);
        $distribution->recipientMemberProfile?->user?->notify(new FundDistributionRecordedNotification($distribution));
    }

    public function markReconciled(FundDistribution $distribution, User $admin): FundDistribution
    {
        if (! in_array($distribution->status, [
            FundDistributionStatusEnum::Distributed,
            FundDistributionStatusEnum::ReadyForDistribution,
        ], true)) {
            throw ValidationException::withMessages([
                'status' => 'Only ready or distributed records can be reconciled.',
            ]);
        }

        return DB::transaction(function () use ($distribution, $admin): FundDistribution {
            $wasAnnounced = $distribution->status === FundDistributionStatusEnum::Distributed;

            $distribution->update([
                'status' => FundDistributionStatusEnum::Reconciled,
                'remaining_balance_cents' => 0,
                'distributed_amount_cents' => $distribution->distribution_amount_cents,
            ]);

            if (! $wasAnnounced) {
                $this->notifyRecipient($distribution);
            }

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Reconciled fund distribution',
                'target' => $distribution->campaign?->title ?? $distribution->recipient_name,
            ]);

            return $distribution->fresh(['campaign']);
        });
    }

    public function setRecipientVisible(FundDistribution $distribution, User $admin, bool $visible): FundDistribution
    {
        return DB::transaction(function () use ($distribution, $admin, $visible): FundDistribution {
            $wasVisible = (bool) $distribution->recipient_visible;

            $distribution->update(['recipient_visible' => $visible]);

            if ($visible && ! $wasVisible && in_array($distribution->status, [
                FundDistributionStatusEnum::Distributed,
                FundDistributionStatusEnum::Reconciled,
            ], true)) {
                $this->notifyRecipient($distribution);
            }

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => $visible
                    ? 'Enabled distribution visibility for bereaved member'
                    : 'Disabled distribution visibility for bereaved member',
                'target' => $distribution->campaign?->title ?? $distribution->recipient_name,
            ]);

            return $distribution->fresh(['campaign']);
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(FundDistribution $distribution): array
    {
        $distribution->loadMissing(['campaign', 'claim', 'recorder']);

        return [
            'id' => (string) $distribution->id,
            'campaignId' => (string) $distribution->campaign_id,
            'campaignTitle' => $distribution->campaign?->title ?? 'Campaign',
            'claimId' => $distribution->claim_id !== null ? (string) $distribution->claim_id : null,
            'recipientName' => $distribution->recipient_name,
            'recipientRelationship' => $distribution->recipient_relationship,
            'collectionMethod' => $distribution->collection_method->value,
            'collectionMethodLabel' => $distribution->collection_method->label(),
            'verifiedContributionsCount' => $distribution->verified_contributions_count,
            'totalExpectedCents' => $distribution->total_expected_cents,
            'totalCollectedCents' => $distribution->total_collected_cents,
            'administrativeFeeCents' => $distribution->administrative_fee_cents,
            'distributionAmountCents' => $distribution->distribution_amount_cents,
            'distributedAmountCents' => $distribution->distributed_amount_cents,
            'remainingBalanceCents' => $distribution->remaining_balance_cents,
            'feeSettlement' => $distribution->fee_settlement->value,
            'feeSettlementLabel' => $distribution->fee_settlement->label(),
            'status' => $distribution->status->value,
            'distributionDate' => $distribution->distribution_date?->toDateString(),
            'paymentReference' => $distribution->payment_reference,
            'adminNotes' => $distribution->admin_notes,
            'recipientVisible' => $distribution->recipient_visible,
            'recordedByName' => $distribution->recorder?->name,
        ];
    }
}
