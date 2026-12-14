<?php

namespace App\Notifications;

use App\Models\CampaignObligation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ContributionReminderNotification extends Notification implements ShouldQueue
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
        $overdue = $this->obligation->daysOverdue() > 0;
        $campaign = $this->obligation->campaign;

        return (new MailMessage)
            ->subject($overdue ? __('Your contribution is overdue') : __('Contribution reminder'))
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line(__('Your contribution of $:amount for ":campaign" has not been received.', [
                'amount' => number_format($this->obligation->amount_due_cents / 100, 2),
                'campaign' => $campaign?->title ?? __('a bereavement campaign'),
            ]))
            ->line(__('Deadline: :date', ['date' => $campaign?->due_at?->toFormattedDateString() ?? '-']))
            ->line(__('An account that is still unpaid on :date is suspended. A late payment starts a new probation period.', [
                'date' => $this->obligation->suspendsOn()?->toFormattedDateString() ?? '-',
            ]))
            ->action(__('Submit payment confirmation'), route('member.contributions.show', $this->obligation));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [];
    }
}
