<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * An admin verified the family's Zelle details on a bereavement claim. Nothing
 * of the details themselves is repeated here; they stay behind sign-in.
 */
class ClaimPaymentDetailsVerifiedNotification extends PortalNotification
{
    public function __construct(
        public int $claimId,
        public string $reference,
    ) {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('View your claim'), route('member.claims.show', $this->claimId));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_CLAIMS,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => route('member.claims.show', $this->claimId, false),
        ];
    }

    private function subject(): string
    {
        return __('Your family Zelle details were verified');
    }

    private function line(): string
    {
        return __('The Zelle details on claim :reference were verified. Members who still owe this support can now see them.', [
            'reference' => $this->reference,
        ]);
    }
}
