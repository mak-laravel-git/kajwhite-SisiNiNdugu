<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * A plain-text email written by an admin.
 */
class ComposedEmailNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public string $mailSubject, public string $body)
    {
        $this->afterCommit();
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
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

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['subject' => $this->mailSubject];
    }
}
