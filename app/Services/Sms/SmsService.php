<?php

namespace App\Services\Sms;

use App\Contracts\SmsDriver;
use App\Models\SmsLog;
use App\Models\User;
use App\Services\SettingsService;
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
        $number = PhoneNumber::e164($user->memberProfile?->phone);

        return $this->deliver($number, (string) $user->memberProfile?->phone, $event, $body, $user);
    }

    /**
     * Send a text to a number typed by an admin (the settings test).
     */
    public function sendToNumber(string $to, string $event, string $body, ?User $user = null): SmsLog
    {
        return $this->deliver(PhoneNumber::e164($to), $to, $event, $body, $user);
    }

    private function deliver(?string $number, string $rawNumber, string $event, string $body, ?User $user): SmsLog
    {
        $driver = $this->driver();

        $log = SmsLog::create([
            'user_id' => $user?->id,
            'to' => $number ?? $rawNumber,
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
        $settings = app(SettingsService::class)->smsEffective();

        return match ($settings['driver']) {
            'twilio' => new TwilioSmsDriver($settings['sid'], $settings['token'], $settings['from'], $settings['messagingServiceSid']),
            default => new LogSmsDriver,
        };
    }

    public static function eventEnabled(string $event): bool
    {
        return app(SettingsService::class)->smsEffective()['events'][$event] ?? false;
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
