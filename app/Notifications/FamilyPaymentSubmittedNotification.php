<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells the member a campaign was raised for that someone says they paid the
 * family, so they can confirm it arrived.
 */
class FamilyPaymentSubmittedNotification extends PortalNotification
{
    /**
     * @param  string  $path  relative path of the payment to review
     */
    public function __construct(public string $memberName, public string $path)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('Review the payment'), url($this->path));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_PAYMENTS,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => $this->path,
        ];
    }

    private function subject(): string
    {
        return __('A payment to your family is waiting for confirmation');
    }

    private function line(): string
    {
        return __(':name submitted a payment to your family. Check that it arrived, then verify it.', [
            'name' => $this->plain($this->memberName),
        ]);
    }
}
