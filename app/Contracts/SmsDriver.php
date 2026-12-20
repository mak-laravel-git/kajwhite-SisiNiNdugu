<?php

namespace App\Contracts;

use App\Services\Sms\SmsResult;

interface SmsDriver
{
    public function name(): string;

    /**
     * Send one text. Must not throw: report a failure in the result.
     */
    public function send(string $to, string $body): SmsResult;
}
