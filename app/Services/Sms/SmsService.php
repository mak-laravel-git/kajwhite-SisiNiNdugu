<?php

namespace App\Services\Sms;

use App\Contracts\SmsDriver;
use App\Models\SmsLog;
use App\Models\User;
use App\Support\PhoneNumber;

class SmsService
{
    /**
     * Send a text to one member, using only that member's own phone number,
     * and record it. Never throws: a failure is stored on the log row so the
     * email and in-app copies of the notification still go out.
     */
    public function send(User $user, string $event, string $body): SmsLog
    {
        $driver = $this->driver();
        $number = PhoneNumber::e164($user->memberProfile?->phone);

        $log = SmsLog::create([
            'user_id' => $user->id,
            'to' => $number ?? (string) $user->memberProfile?->phone,
            'event' => $event,
            'body' => $body,
            'driver' => $driver->name(),
            'status' => 'skipped',
            'error' => $number === null ? 'No valid phone number' : null,
        ]);

        if ($number === null) {
            return $log;
        }

        $result = $driver->send($number, $body);

        $log->update([
            'status' => $result->status,
            'provider_message_id' => $result->providerMessageId,
            'error' => $result->error,
        ]);

        return $log;
    }

    public function driver(): SmsDriver
    {
        return match (config('sms.driver')) {
            'twilio' => new TwilioSmsDriver,
            default => new LogSmsDriver,
        };
    }

    public static function eventEnabled(string $event): bool
    {
        return (bool) config("sms.events.{$event}", false);
    }

    /**
     * Compose the final text: the message plus the opt-out line.
     */
    public static function compose(string $message): string
    {
        $footer = (string) config('sms.footer');

        return trim($message.($footer === '' ? '' : ' '.$footer));
    }
}
