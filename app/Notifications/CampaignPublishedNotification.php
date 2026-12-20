<?php

namespace App\Notifications;

use App\Contracts\SmsNotification;
use App\Models\CampaignObligation;
use Illuminate\Notifications\Messages\MailMessage;

class CampaignPublishedNotification extends PortalNotification implements SmsNotification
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
            ->line(__('A bereavement campaign has been published: :campaign.', ['campaign' => $this->title()]))
            ->line($this->terms())
            ->action(__('View your contribution'), route('member.contributions.show', $this->obligation));
    }

    public function smsEvent(object $notifiable): ?string
    {
        return 'campaign_published';
    }

    public function toSms(object $notifiable): string
    {
        return __('SNN: New bereavement campaign :campaign. Your contribution is $:amount, due :date. Details: :url', [
            'campaign' => $this->title(),
            'amount' => number_format($this->obligation->amount_due_cents / 100, 2),
            'date' => $this->obligation->campaign->due_at?->toFormattedDateString() ?? '-',
            'url' => route('member.contributions.show', $this->obligation),
        ]);
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_CAMPAIGNS,
            'title' => $this->subject(),
            'message' => $this->terms(),
            'url' => route('member.contributions.show', $this->obligation, false),
        ];
    }

    private function subject(): string
    {
        return __('New bereavement campaign: :campaign', ['campaign' => $this->title()]);
    }

    private function title(): string
    {
        return $this->plain($this->obligation->campaign->title);
    }

    private function terms(): string
    {
        return __('Your contribution is $:amount. Please pay it by :date.', [
            'amount' => number_format($this->obligation->amount_due_cents / 100, 2),
            'date' => $this->obligation->campaign->due_at?->toFormattedDateString() ?? '-',
        ]);
    }
}
