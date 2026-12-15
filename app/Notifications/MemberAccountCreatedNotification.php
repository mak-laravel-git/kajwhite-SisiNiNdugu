<?php

namespace App\Notifications;

use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Encrypted on the queue, because the email carries a temporary password. The
 * portal copy carries neither the password nor the activation link.
 */
class MemberAccountCreatedNotification extends PortalNotification implements ShouldBeEncrypted
{
    public function __construct(
        public string $temporaryPassword,
        public string $activationUrl,
        public bool $existingMember = false,
    ) {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject(__('Activate your Sisi Ni Ndugu account'))
            ->greeting(__('Welcome to Sisi Ni Ndugu'))
            ->line($this->introduction())
            ->line(__('Temporary password: :password', ['password' => $this->temporaryPassword]))
            ->line(__('For security, set your own password using the activation link below. The link expires after a short time.'))
            ->action(__('Set your password'), $this->activationUrl)
            ->line(__('If you did not expect this email, please contact Sisi Ni Ndugu support.'));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_MEMBERSHIP,
            'title' => __('Welcome to Sisi Ni Ndugu'),
            'message' => $this->introduction(),
            'url' => route('member.membership', absolute: false),
        ];
    }

    private function introduction(): string
    {
        return $this->existingMember
            ? __('An administrator set up your online account for your existing Sisi Ni Ndugu membership.')
            : __('An administrator created a membership account for you. Your application is pending approval.');
    }
}
