<?php

namespace App\Notifications;

use App\Services\SettingsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * An admin's answer to a website inquiry. The original message is not quoted,
 * so the form cannot be used to send a stranger's text to someone else.
 */
class ContactMessageReplyNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public string $senderName,
        public string $messageSubject,
        public string $reply,
    ) {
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
            ->subject("Re: {$this->messageSubject}")
            ->replyTo(app(SettingsService::class)->organization()['email'])
            ->view(['text' => 'mail.contact-reply'], [
                'senderName' => $this->senderName,
                'reply' => $this->reply,
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['subject' => $this->messageSubject];
    }
}
