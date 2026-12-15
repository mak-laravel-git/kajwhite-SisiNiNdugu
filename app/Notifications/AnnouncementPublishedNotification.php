<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells a member a death announcement was published.
 */
class AnnouncementPublishedNotification extends PortalNotification
{
    public function __construct(public int $announcementId, public string $deceasedName)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('Read the announcement'), route('member.announcements.show', $this->announcementId));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_CAMPAIGNS,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => route('member.announcements.show', $this->announcementId, false),
        ];
    }

    private function subject(): string
    {
        return __('Death announcement: :name', ['name' => $this->deceasedName]);
    }

    private function line(): string
    {
        return __('With sorrow, we share a death announcement for :name.', ['name' => $this->deceasedName]);
    }
}
