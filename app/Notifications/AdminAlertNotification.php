<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells the admins a member did something that waits for them.
 */
class AdminAlertNotification extends PortalNotification
{
    public const APPLICATION = 'application';

    public const REAPPLICATION = 'reapplication';

    public const JOINING_FEE_SUBMITTED = 'joining_fee_submitted';

    public const CONTRIBUTION_SUBMITTED = 'contribution_submitted';

    public const CLAIM_SUBMITTED = 'claim_submitted';

    public const CLAIM_INFORMATION = 'claim_information';

    public const CLAIM_PAYMENT_DETAILS = 'claim_payment_details';

    public const CHANGE_REQUEST = 'change_request';

    public const TESTIMONIAL = 'testimonial';

    /**
     * @param  string  $path  relative path of the admin page to act on
     */
    public function __construct(
        public string $event,
        public string $memberName,
        public string $path,
    ) {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        [$subject, $line] = $this->content();

        return (new MailMessage)
            ->subject($subject)
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($line)
            ->action(__('Open in the admin portal'), url($this->path));
    }

    protected function portalData(object $notifiable): array
    {
        [$subject, $line, $category] = $this->content();

        return [
            'category' => $category,
            'title' => $subject,
            'message' => $line,
            'url' => $this->path,
        ];
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     */
    private function content(): array
    {
        $values = ['name' => $this->plain($this->memberName)];

        return match ($this->event) {
            self::APPLICATION => [
                __('New membership application'),
                __(':name applied for membership.', $values),
                self::CATEGORY_MEMBERSHIP,
            ],
            self::REAPPLICATION => [
                __('New reapplication'),
                __(':name reapplied for membership.', $values),
                self::CATEGORY_MEMBERSHIP,
            ],
            self::JOINING_FEE_SUBMITTED => [
                __('Membership fee payment to verify'),
                __(':name submitted a membership fee payment.', $values),
                self::CATEGORY_PAYMENTS,
            ],
            self::CONTRIBUTION_SUBMITTED => [
                __('Contribution payment to verify'),
                __(':name submitted a contribution payment.', $values),
                self::CATEGORY_PAYMENTS,
            ],
            self::CLAIM_SUBMITTED => [
                __('New bereavement claim'),
                __(':name submitted a bereavement claim.', $values),
                self::CATEGORY_CLAIMS,
            ],
            self::CLAIM_INFORMATION => [
                __('Claim information received'),
                __(':name sent more information for a claim.', $values),
                self::CATEGORY_CLAIMS,
            ],
            self::CLAIM_PAYMENT_DETAILS => [
                __('Zelle details to verify'),
                __(':name updated the family Zelle details. They need verifying again.', $values),
                self::CATEGORY_CLAIMS,
            ],
            self::CHANGE_REQUEST => [
                __('New change request'),
                __(':name asked to change their membership information.', $values),
                self::CATEGORY_MEMBERSHIP,
            ],
            default => [
                __('Testimonial to review'),
                __(':name submitted a testimonial.', $values),
                self::CATEGORY_GENERAL,
            ],
        };
    }
}
