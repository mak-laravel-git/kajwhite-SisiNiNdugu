<?php

namespace App\Notifications;

use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Asks an imported member to set their own password. Encrypted on the queue
 * because the link carries a reset token.
 */
class AccountActivationNotification extends PortalNotification implements ShouldBeEncrypted
{
    public function __construct(public string $activationUrl)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject(__('Activate your Sisi Ni Ndugu account'))
            ->greeting(__('Welcome to Sisi Ni Ndugu'))
            ->line(__('Your existing Sisi Ni Ndugu membership is now available online. Set your password to sign in to your member portal.'))
            ->action(__('Set your password'), $this->activationUrl)
            ->line(__('The link expires after a short time. If it has expired, use "Forgot password" on the login page to get a new one.'))
            ->line(__('If you did not expect this email, please contact Sisi Ni Ndugu support.'));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_MEMBERSHIP,
            'title' => __('Welcome to Sisi Ni Ndugu'),
            'message' => __('Your existing membership is now available online.'),
            'url' => route('member.membership', absolute: false),
        ];
    }
}
