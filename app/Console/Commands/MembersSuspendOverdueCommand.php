<?php

namespace App\Console\Commands;

use App\Services\MembershipSuspensionService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('members:suspend-overdue {--dry-run : List members who would be suspended without changing data}')]
#[Description('Suspend approved members with unpaid contributions after the suspension grace period')]
class MembersSuspendOverdueCommand extends Command
{
    public function handle(MembershipSuspensionService $suspension): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $result = $suspension->suspendForOverdueContributions(dryRun: $dryRun);

        if ($result['count'] === 0) {
            $this->info('No approved members qualify for overdue suspension.');

            return self::SUCCESS;
        }

        $rows = [];

        foreach ($result['profiles'] as $profile) {
            $rows[] = [
                $profile->id,
                $profile->user->name,
                $profile->membership_number ?? '—',
            ];
        }

        $this->table(['ID', 'Name', 'Membership #'], $rows);

        if ($dryRun) {
            $this->info("Dry run: {$result['count']} member(s) would be suspended.");
            $this->comment('Dry run: no membership statuses were changed.');

            return self::SUCCESS;
        }

        $this->info("Suspended {$result['count']} member(s) for overdue contributions.");

        return self::SUCCESS;
    }
}
