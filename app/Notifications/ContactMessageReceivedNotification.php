<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells the admins a website inquiry arrived. Typed text is shown literally, because the name and
 * subject are typed by strangers and must not turn into links or markup.
 */
class ContactMessageReceivedNotification extends PortalNotification
{
    public function __construct(
        public int $contactMessageId,
        public string $senderName,
        public string $messageSubject,
    ) {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject(__('New contact message'))
            ->markdown('mail.contact-received', [
                'adminName' => $notifiable->name,
                'senderName' => $this->senderName,
                'messageSubject' => $this->messageSubject,
                'url' => route('admin.contact-messages.show', $this->contactMessageId),
            ]);
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_GENERAL,
            'title' => __('New contact message'),
            'message' => __(':name wrote: :subject', ['name' => $this->senderName, 'subject' => $this->messageSubject]),
            'url' => route('admin.contact-messages.show', $this->contactMessageId, false),
        ];
    }
}
