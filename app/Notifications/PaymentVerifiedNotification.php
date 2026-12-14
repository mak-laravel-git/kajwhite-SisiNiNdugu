<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * A joining fee (no campaign) or a campaign contribution was verified.
 */
class PaymentVerifiedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $amountCents,
        public string $url,
        public ?string $campaignTitle = null,
    ) {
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
        $amount = number_format($this->amountCents / 100, 2);
        $message = (new MailMessage)->greeting(__('Hello :name', ['name' => $notifiable->name]));

        if ($this->campaignTitle === null) {
            $message->subject(__('Your joining fee is verified'))
                ->line(__('We verified your joining fee payment of $:amount. Thank you.', ['amount' => $amount]));
        } else {
            $message->subject(__('Your contribution is verified'))
                ->line(__('We verified your contribution of $:amount for ":campaign". Thank you.', [
                    'amount' => $amount,
                    'campaign' => str_replace(['[', ']', '<', '>'], ['(', ')', '', ''], $this->campaignTitle),
                ]));
        }

        return $message->action(__('View your payment'), $this->url);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['amount_cents' => $this->amountCents];
    }
}
