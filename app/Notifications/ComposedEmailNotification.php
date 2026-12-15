<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * A plain-text email written by an admin.
 */
class ComposedEmailNotification extends PortalNotification
{
    public function __construct(public string $mailSubject, public string $body)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->mailSubject)
            ->view(['text' => 'mail.composed'], [
                'name' => $notifiable->name,
                'body' => $this->body,
            ]);
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_GENERAL,
            'title' => $this->mailSubject,
            'message' => $this->body,
            'url' => null,
        ];
    }
}
