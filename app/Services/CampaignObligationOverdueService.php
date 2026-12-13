<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Models\CampaignObligation;
use Carbon\CarbonInterface;

class CampaignObligationOverdueService
{
    /**
     * Mark unpaid/rejected obligations overdue when the campaign due_at has passed.
     * Submitted proofs are left alone so in-flight verification is not broken.
     *
     * @return array{count: int, ids: list<int|string>}
     */
    public function markOverdue(?CarbonInterface $asOf = null, bool $dryRun = false): array
    {
        $asOf ??= now();

        $query = CampaignObligation::query()
            ->whereIn('status', [
                CampaignObligationStatusEnum::Unpaid,
                CampaignObligationStatusEnum::Rejected,
            ])
            ->whereHas('campaign', function ($campaign) use ($asOf): void {
                $campaign->whereNotNull('due_at')
                    ->where('due_at', '<=', $asOf);
            });

        $ids = $query->pluck('id')->all();

        if ($ids === [] || $dryRun) {
            return [
                'count' => count($ids),
                'ids' => $ids,
            ];
        }

        CampaignObligation::query()
            ->whereIn('id', $ids)
            ->update([
                'status' => CampaignObligationStatusEnum::Overdue,
            ]);

        return [
            'count' => count($ids),
            'ids' => $ids,
        ];
    }
}
