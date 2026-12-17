<?php

namespace App\Console\Commands;

use App\Services\AnnualFeeService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('membership:annual-fees {--dry-run : Count what would happen without changing data}')]
#[Description('Issue annual membership fees, send reminders and suspend unpaid members')]
class MembershipAnnualFeesCommand extends Command
{
    public function handle(AnnualFeeService $fees): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $result = $fees->run($dryRun);

        $this->info(($dryRun ? 'Dry run. ' : '')."Fees issued: {$result['issued']}, reminders: {$result['reminded']}, suspensions: {$result['suspended']}.");

        return self::SUCCESS;
    }
}
