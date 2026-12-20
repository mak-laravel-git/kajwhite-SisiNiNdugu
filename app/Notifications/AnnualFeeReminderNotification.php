<?php

namespace App\Notifications;

use App\Contracts\SmsNotification;
use App\Models\JoiningFeeObligation;
use App\Services\AnnualFeeService;
use Illuminate\Notifications\Messages\MailMessage;

class AnnualFeeReminderNotification extends PortalNotification implements SmsNotification
{
    public function __construct(public JoiningFeeObligation $fee, public bool $beforeRemoval = false)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->owed())
            ->line($this->consequence())
            ->action(__('Submit payment confirmation'), route('member.joining-fee'));
    }

    public function smsEvent(object $notifiable): ?string
    {
        return $this->beforeRemoval ? 'annual_fee_final_warning' : null;
    }

    public function toSms(object $notifiable): string
    {
        return __('SNN: Final warning. Your annual fee of $:amount is unpaid and your membership is permanently removed on :date unless paid. Pay: :url', [
            'amount' => number_format($this->fee->amount_cents / 100, 2),
            'date' => $this->fee->due_date?->copy()->addDays(AnnualFeeService::REMOVAL_AFTER_DAYS)->toFormattedDateString() ?? '-',
            'url' => route('member.joining-fee'),
        ]);
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_PAYMENTS,
            'title' => $this->subject(),
            'message' => $this->owed().' '.$this->consequence(),
            'url' => route('member.joining-fee', absolute: false),
        ];
    }

    private function subject(): string
    {
        return $this->beforeRemoval
            ? __('Your membership will be permanently removed')
            : __('Your annual membership fee is due');
    }

    private function owed(): string
    {
        $message = $this->beforeRemoval
            ? 'Your annual membership fee of $:amount was due on :date and is still unpaid.'
            : 'Your annual membership fee of $:amount is due by :date.';

        return __($message, [
            'amount' => number_format($this->fee->amount_cents / 100, 2),
            'date' => $this->fee->due_date?->toFormattedDateString() ?? '-',
        ]);
    }

    private function consequence(): string
    {
        if ($this->beforeRemoval) {
            return __('Your membership is permanently removed on :date unless the fee is paid.', [
                'date' => $this->fee->due_date?->copy()->addDays(AnnualFeeService::REMOVAL_AFTER_DAYS)->toFormattedDateString() ?? '-',
            ]);
        }

        return __('A membership with an unpaid annual fee is suspended after that date, and permanently removed :days days later.', [
            'days' => AnnualFeeService::REMOVAL_AFTER_DAYS,
        ]);
    }
}
