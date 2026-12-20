<?php

namespace App\Channels;

use App\Contracts\SmsNotification;
use App\Models\User;
use App\Services\Sms\SmsService;
use Illuminate\Notifications\Notification;

class SmsChannel
{
    public function __construct(private SmsService $sms) {}

    public function send(object $notifiable, Notification $notification): void
    {
        if (! $notifiable instanceof User || ! $notification instanceof SmsNotification) {
            return;
        }

        $event = $notification->smsEvent($notifiable);

        if ($event === null || ! SmsService::eventEnabled($event)) {
            return;
        }

        $this->sms->send($notifiable, $event, SmsService::compose($notification->toSms($notifiable)));
    }
}
