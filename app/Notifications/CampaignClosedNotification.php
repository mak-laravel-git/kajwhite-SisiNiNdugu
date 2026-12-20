<?php

namespace App\Notifications;

use App\Models\CampaignObligation;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * A published campaign was closed while the member still owed on it.
 */
class CampaignClosedNotification extends PortalNotification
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
        return __('Campaign closed: :campaign', ['campaign' => $this->plain($this->obligation->campaign->title)]);
    }

    private function line(): string
    {
        return __('SNN has closed this campaign. Sign in to see where your contribution stands.');
    }
}
