<?php

namespace App\Services\Sms;

use App\Contracts\SmsDriver;
use Illuminate\Support\Facades\Http;
use Throwable;

class TwilioSmsDriver implements SmsDriver
{
    public function name(): string
    {
        return 'twilio';
    }

    public function send(string $to, string $body): SmsResult
    {
        $sid = (string) config('sms.twilio.sid');
        $sender = config('sms.twilio.messaging_service_sid')
            ? ['MessagingServiceSid' => config('sms.twilio.messaging_service_sid')]
            : ['From' => config('sms.twilio.from')];

        if ($sid === '' || (string) config('sms.twilio.token') === '' || array_filter($sender) === []) {
            return SmsResult::failed('Twilio is not configured');
        }

        try {
            $response = Http::asForm()
                ->withBasicAuth($sid, (string) config('sms.twilio.token'))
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
