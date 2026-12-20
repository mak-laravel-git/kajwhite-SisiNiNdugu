<?php

namespace App\Services\Sms;

use App\Contracts\SmsDriver;

/**
 * Nothing leaves the server: the text is only recorded in sms_logs.
 */
class LogSmsDriver implements SmsDriver
{
    public function name(): string
    {
        return 'log';
    }

    public function send(string $to, string $body): SmsResult
    {
        return SmsResult::logged();
    }
}
