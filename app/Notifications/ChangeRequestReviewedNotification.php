<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

class ChangeRequestReviewedNotification extends PortalNotification
{
    public function __construct(public bool $applied)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('View your change requests'), route('member.change-requests.index'));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_MEMBERSHIP,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => route('member.change-requests.index', absolute: false),
        ];
    }

    private function subject(): string
    {
        return $this->applied
            ? __('Your change request was applied')
            : __('Your change request was declined');
    }

    private function line(): string
    {
        return $this->applied
            ? __('An administrator updated your membership information as you asked.')
            : __('An administrator did not apply your change. Sign in to see the response.');
    }
}
