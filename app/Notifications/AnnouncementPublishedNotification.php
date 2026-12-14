<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Tells a member a death announcement was published.
 */
class AnnouncementPublishedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public int $announcementId, public string $deceasedName)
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
            ->subject(__('Death announcement: :name', ['name' => $this->deceasedName]))
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line(__('With sorrow, we share a death announcement for :name.', ['name' => $this->deceasedName]))
            ->action(__('Read the announcement'), route('member.announcements.show', $this->announcementId));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['announcement_id' => $this->announcementId];
    }
}
