<?php

namespace App\Notifications;

use App\Models\Claim;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells a member where their bereavement claim stands. No names or notes from
 * the claim; those stay behind sign-in.
 */
class ClaimStatusNotification extends PortalNotification
{
    public const SUBMITTED = 'submitted';

    public const APPROVED = 'approved';

    public const REJECTED = 'rejected';

    public const INFO_REQUIRED = 'info_required';

    public function __construct(
        public int $claimId,
        public string $reference,
        public string $event,
    ) {
        parent::__construct();
    }

    public static function for(Claim $claim, string $event): self
    {
        return new self($claim->id, $claim->reference, $event);
    }

    public function toMail(object $notifiable): MailMessage
    {
        [$subject, $line] = $this->content();

        return (new MailMessage)
            ->subject($subject)
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($line)
            ->action(__('View your claim'), route('member.claims.show', $this->claimId));
    }

    protected function portalData(object $notifiable): array
    {
        [$subject, $line] = $this->content();

        return [
            'category' => self::CATEGORY_CLAIMS,
            'title' => $subject,
            'message' => $line,
            'url' => route('member.claims.show', $this->claimId, false),
        ];
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function content(): array
    {
        $values = ['reference' => $this->reference];

        return match ($this->event) {
            self::SUBMITTED => [
                __('Bereavement claim received'),
                __('Claim :reference was received and is waiting for review.', $values),
            ],
            self::APPROVED => [
                __('Your bereavement claim is approved'),
                __('Claim :reference has been approved.', $values),
            ],
            self::REJECTED => [
                __('Update on your bereavement claim'),
                __('Claim :reference was not approved. Sign in to see the details.', $values),
            ],
            default => [
                __('More information needed for your claim'),
                __('We need more information to review claim :reference. Sign in to see what is needed.', $values),
            ],
        };
    }
}
