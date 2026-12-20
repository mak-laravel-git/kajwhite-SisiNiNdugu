<?php

namespace App\Contracts;

/**
 * A notification that may also be sent to the member as a text message.
 */
interface SmsNotification
{
    /**
     * Key of the event in config/sms.php "events".
     */
    public function smsEvent(object $notifiable): ?string;

    /**
     * The text for this member only. Never another member's data.
     */
    public function toSms(object $notifiable): string;
}
