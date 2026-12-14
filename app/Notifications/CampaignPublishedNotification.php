<?php

namespace App\Notifications;

use App\Models\CampaignObligation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class CampaignPublishedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public CampaignObligation $obligation)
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
        $campaign = $this->obligation->campaign;

        // The title is admin-entered: keep it from becoming a link or HTML.
        $title = str_replace(['[', ']', '<', '>'], ['(', ')', '', ''], $campaign->title);

        return (new MailMessage)
            ->subject(__('New bereavement campaign: :campaign', ['campaign' => $title]))
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line(__('A bereavement campaign has been published: :campaign.', ['campaign' => $title]))
            ->line(__('Your contribution is $:amount. Please pay it by :date.', [
                'amount' => number_format($this->obligation->amount_due_cents / 100, 2),
                'date' => $campaign->due_at?->toFormattedDateString() ?? '-',
            ]))
            ->action(__('View your contribution'), route('member.contributions.show', $this->obligation));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['obligation_id' => $this->obligation->id];
    }
}
