<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class MemberAccountCreatedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public string $temporaryPassword,
        public string $activationUrl,
        public bool $existingMember = false,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject(__('Activate your Sisi Ni Ndugu account'))
            ->greeting(__('Welcome to Sisi Ni Ndugu'))
            ->line($this->existingMember
                ? __('An administrator set up your online account for your existing Sisi Ni Ndugu membership.')
                : __('An administrator created a membership account for you. Your application is pending approval.'))
            ->line(__('Temporary password: :password', ['password' => $this->temporaryPassword]))
            ->line(__('For security, set your own password using the activation link below. The link expires after a short time.'))
            ->action(__('Set your password'), $this->activationUrl)
            ->line(__('If you did not expect this email, please contact Sisi Ni Ndugu support.'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [];
    }
}
