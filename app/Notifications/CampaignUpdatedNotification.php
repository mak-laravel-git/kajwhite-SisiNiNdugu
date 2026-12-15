<?php

namespace App\Notifications;

use App\Models\CampaignObligation;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * The amount or deadline of a published campaign changed.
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

    /**
     * Someone who already paid, or whose payment is waiting to be verified,
     * keeps the amount they paid.
     */
    private function line(): string
    {
        $campaign = $this->obligation->campaign;
        $values = [
            'amount' => number_format($campaign->amount_per_member_cents / 100, 2),
            'date' => $campaign->due_at?->toFormattedDateString() ?? '-',
        ];

        return in_array($this->obligation->status, CampaignObligation::owedStatuses(), true)
            ? __('The contribution is now $:amount and the deadline is :date.', $values)
            : __('The contribution is now $:amount and the deadline is :date. The payment you already sent is not changed.', $values);
    }
}
