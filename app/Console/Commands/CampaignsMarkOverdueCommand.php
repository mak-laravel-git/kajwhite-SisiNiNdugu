<?php

namespace App\Console\Commands;

use App\Services\CampaignObligationOverdueService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('campaigns:mark-overdue {--dry-run : Count due obligations without changing data}')]
#[Description('Mark unpaid or rejected campaign obligations overdue after the campaign due date')]
class CampaignsMarkOverdueCommand extends Command
{
    public function handle(CampaignObligationOverdueService $overdue): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $result = $overdue->markOverdue(dryRun: $dryRun);

        if ($result['count'] === 0) {
            $this->info('No unpaid or rejected obligations past their campaign due date.');

            return self::SUCCESS;
        }

        if ($dryRun) {
            $this->info("Dry run: {$result['count']} obligation(s) would be marked overdue.");
            $this->comment('Dry run: no obligation statuses were changed.');

            return self::SUCCESS;
        }

        $this->info("Marked {$result['count']} obligation(s) overdue.");

        return self::SUCCESS;
    }
}
