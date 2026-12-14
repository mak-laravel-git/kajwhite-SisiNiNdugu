<?php

namespace App\Console\Commands;

use App\Services\ContributionReminderService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('campaigns:send-reminders')]
#[Description('Email members whose contribution is due soon or has just become overdue')]
class CampaignsSendRemindersCommand extends Command
{
    public function handle(ContributionReminderService $reminders): int
    {
        $result = $reminders->sendAutomatic();

        $this->info("Sent {$result['dueSoon']} upcoming-deadline and {$result['overdue']} overdue reminder(s).");

        return self::SUCCESS;
    }
}
