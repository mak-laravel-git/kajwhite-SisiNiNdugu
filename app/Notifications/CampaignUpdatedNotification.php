<?php

namespace App\Notifications;

use App\Models\CampaignObligation;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * The deadline of a published campaign changed.
 */
class CampaignUpdatedNotification extends PortalNotification
{
    public function __construct(public CampaignObligation $obligation)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('View your contribution'), route('member.contributions.show', $this->obligation));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_CAMPAIGNS,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => route('member.contributions.show', $this->obligation, false),
        ];
    }

    private function subject(): string
    {
        return __('Campaign updated: :campaign', ['campaign' => $this->plain($this->obligation->campaign->title)]);
    }

    private function line(): string
    {
        return __('The deadline is now :date.', [
            'date' => $this->obligation->campaign->due_at?->toFormattedDateString() ?? '-',
        ]);
    }
}
