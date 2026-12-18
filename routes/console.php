<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('campaigns:mark-overdue')->daily();
Schedule::command('members:suspend-overdue')->daily();
Schedule::command('membership:annual-fees')->daily();
// Mid-morning on the US east coast (the app runs in UTC).
Schedule::command('campaigns:send-reminders')->dailyAt('14:00');
// Probation-ended members with nothing unpaid become fully active without an admin click.
Schedule::command('members:review-eligibility')->daily();
