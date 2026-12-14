<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Tells the admins a website inquiry arrived. Plain text, because the name and
 * subject are typed by strangers and must not turn into links or markup.
 */
class ContactMessageReceivedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $contactMessageId,
        public string $senderName,
        public string $messageSubject,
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
            ->subject(__('New contact message'))
            ->view(['text' => 'mail.contact-received'], [
                'adminName' => $notifiable->name,
                'senderName' => $this->senderName,
                'messageSubject' => $this->messageSubject,
                'url' => route('admin.contact-messages.show', $this->contactMessageId),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['contact_message_id' => $this->contactMessageId];
    }
}
