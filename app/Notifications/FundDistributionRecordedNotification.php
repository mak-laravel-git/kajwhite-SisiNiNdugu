<?php

namespace App\Notifications;

use App\Models\FundDistribution;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells the bereaved member a fund distribution is now visible to them. No
 * amounts here; those stay behind sign-in.
 */
class FundDistributionRecordedNotification extends PortalNotification
{
    public function __construct(public FundDistribution $distribution)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('View the distribution'), route('member.distributions.show', $this->distribution));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_PAYMENTS,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => route('member.distributions.show', $this->distribution, false),
        ];
    }

    private function subject(): string
    {
        return __('Fund distribution recorded');
    }

    private function line(): string
    {
        return __('A distribution for :campaign is now available to view.', [
            'campaign' => $this->plain($this->distribution->campaign?->title ?? __('your campaign')),
        ]);
    }
}
