<?php

namespace App\Notifications;

use App\Contracts\SmsNotification;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * A membership fee (no campaign) or a campaign contribution was verified.
 */
class PaymentVerifiedNotification extends PortalNotification implements SmsNotification
{
    public function __construct(
        public int $amountCents,
        public string $url,
        public ?string $campaignTitle = null,
    ) {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('View your payment'), $this->url);
    }

    public function smsEvent(object $notifiable): ?string
    {
        return 'payment_verified';
    }

    public function toSms(object $notifiable): string
    {
        return __('SNN: We verified your payment of $:amount. Thank you. Details: :url', [
            'amount' => number_format($this->amountCents / 100, 2),
            'url' => $this->url,
        ]);
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_PAYMENTS,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => parse_url($this->url, PHP_URL_PATH),
        ];
    }

    private function subject(): string
    {
        return $this->campaignTitle === null
            ? __('Your membership fee is verified')
            : __('Your contribution is verified');
    }

    private function line(): string
    {
        $amount = number_format($this->amountCents / 100, 2);

        return $this->campaignTitle === null
            ? __('We verified your membership fee payment of $:amount. Thank you.', ['amount' => $amount])
            : __('We verified your contribution of $:amount for ":campaign". Thank you.', [
                'amount' => $amount,
                'campaign' => $this->plain($this->campaignTitle),
            ]);
    }
}
