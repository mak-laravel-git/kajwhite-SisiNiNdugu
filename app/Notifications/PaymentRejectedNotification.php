<?php

namespace App\Notifications;

use App\Contracts\SmsNotification;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * A membership fee (no campaign) or a contribution payment was not accepted. The
 * reason stays behind sign-in.
 */
class PaymentRejectedNotification extends PortalNotification implements SmsNotification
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
            ->action(__('Review your payment'), $this->url);
    }

    public function smsEvent(object $notifiable): ?string
    {
        return 'payment_rejected';
    }

    public function toSms(object $notifiable): string
    {
        return __('SNN: We could not verify your payment of $:amount. Sign in to see why and submit it again: :url', [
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
            ? __('Your membership fee payment was not accepted')
            : __('Your contribution payment was not accepted');
    }

    private function line(): string
    {
        $amount = number_format($this->amountCents / 100, 2);

        return $this->campaignTitle === null
            ? __('We could not verify your membership fee payment of $:amount. Sign in to see why and submit it again.', ['amount' => $amount])
            : __('We could not verify your contribution of $:amount for ":campaign". Sign in to see why and submit it again.', [
                'amount' => $amount,
                'campaign' => $this->plain($this->campaignTitle),
            ]);
    }
}
