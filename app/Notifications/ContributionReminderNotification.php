<?php

namespace App\Notifications;

use App\Contracts\SmsNotification;
use App\Models\CampaignObligation;
use Illuminate\Notifications\Messages\MailMessage;

class ContributionReminderNotification extends PortalNotification implements SmsNotification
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
            ->line($this->owed())
            ->line($this->deadline())
            ->line($this->suspension())
            ->action(__('Submit payment confirmation'), route('member.contributions.show', $this->obligation));
    }

    public function smsEvent(object $notifiable): ?string
    {
        return $this->obligation->daysOverdue() > 0 ? 'contribution_overdue' : 'contribution_due_soon';
    }

    public function toSms(object $notifiable): string
    {
        $amount = number_format($this->obligation->amount_due_cents / 100, 2);
        $due = $this->obligation->campaign?->due_at?->toFormattedDateString() ?? '-';
        $url = route('member.contributions.show', $this->obligation);

        if ($this->obligation->daysOverdue() > 0) {
            return __('SNN: Your contribution of $:amount was due :due and is overdue. An account still unpaid on :suspend is suspended. Pay now: :url', [
                'amount' => $amount,
                'due' => $due,
                'suspend' => $this->obligation->suspendsOn()?->toFormattedDateString() ?? '-',
                'url' => $url,
            ]);
        }

        return __('SNN: Reminder: your contribution of $:amount is due :due. Details: :url', [
            'amount' => $amount,
            'due' => $due,
            'url' => $url,
        ]);
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_PAYMENTS,
            'title' => $this->subject(),
            'message' => implode(' ', [$this->owed(), $this->deadline().'.', $this->suspension()]),
            'url' => route('member.contributions.show', $this->obligation, false),
        ];
    }

    private function subject(): string
    {
        return $this->obligation->daysOverdue() > 0
            ? __('Your contribution is overdue')
            : __('Contribution reminder');
    }

    private function owed(): string
    {
        return __('Your contribution of $:amount for ":campaign" has not been received.', [
            'amount' => number_format($this->obligation->amount_due_cents / 100, 2),
            'campaign' => $this->plain($this->obligation->campaign?->title ?? __('a bereavement campaign')),
        ]);
    }

    private function deadline(): string
    {
        return __('Deadline: :date', ['date' => $this->obligation->campaign?->due_at?->toFormattedDateString() ?? '-']);
    }

    private function suspension(): string
    {
        return __('An account that is still unpaid on :date is suspended. A late payment starts a new probation period.', [
            'date' => $this->obligation->suspendsOn()?->toFormattedDateString() ?? '-',
        ]);
    }
}
