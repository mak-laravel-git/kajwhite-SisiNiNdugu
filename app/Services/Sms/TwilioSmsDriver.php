<?php

namespace App\Services\Sms;

use App\Contracts\SmsDriver;
use Illuminate\Support\Facades\Http;
use Throwable;

class TwilioSmsDriver implements SmsDriver
{
    public function __construct(
        private string $sid = '',
        private string $token = '',
        private string $from = '',
        private string $messagingServiceSid = '',
    ) {}

    public function name(): string
    {
        return 'twilio';
    }

    public function send(string $to, string $body): SmsResult
    {
        $sid = $this->sid;
        $sender = $this->messagingServiceSid !== ''
            ? ['MessagingServiceSid' => $this->messagingServiceSid]
            : ['From' => $this->from];

        if ($sid === '' || $this->token === '' || array_filter($sender) === []) {
            return SmsResult::failed('Twilio is not configured');
        }

        try {
            $response = Http::asForm()
                ->withBasicAuth($sid, $this->token)
                ->connectTimeout(5)
                ->timeout(15)
                ->retry(2, 500, throw: false)
                ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                    'To' => $to,
                    'Body' => $body,
                    ...$sender,
                ]);
        } catch (Throwable $exception) {
            return SmsResult::failed($exception::class);
        }

        if ($response->successful()) {
            return SmsResult::sent($response->json('sid'));
        }

        return SmsResult::failed('Twilio error '.($response->json('code') ?? $response->status()));
    }
}
