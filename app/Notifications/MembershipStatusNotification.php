<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Tells a member their membership status changed. Deliberately carries no
 * reasons, admin notes or claim details; those stay behind sign-in.
 */
class MembershipStatusNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public const APPLICATION_RECEIVED = 'application_received';

    public const REAPPLICATION_RECEIVED = 'reapplication_received';

    public const APPROVED = 'approved';

    public const REJECTED = 'rejected';

    public const SUSPENDED = 'suspended';

    public const REINSTATED = 'reinstated';

    public const PROBATION_RESTARTED = 'probation_restarted';

    public const REMOVED = 'removed';

    public const TERMINATED = 'terminated';

    public function __construct(public string $event)
    {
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
        [$subject, $line] = $this->content();

        return (new MailMessage)
            ->subject($subject)
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($line)
            ->action(__('View your membership'), route('member.membership'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['event' => $this->event];
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function content(): array
    {
        return match ($this->event) {
            self::APPLICATION_RECEIVED => [
                __('We received your membership application'),
                __('Your application is pending approval. Pay the $20 joining fee so it can be reviewed.'),
            ],
            self::REAPPLICATION_RECEIVED => [
                __('We received your reapplication'),
                __('Your reapplication is pending approval. Pay the $20 joining fee so it can be reviewed.'),
            ],
            self::APPROVED => [
                __('Your membership is approved'),
                __('Welcome. Your membership is approved and your probationary period has started.'),
            ],
            self::REJECTED => [
                __('Update on your membership application'),
                __('Your application was not approved. Sign in to see the details.'),
            ],
            self::SUSPENDED => [
                __('Your membership is suspended'),
                __('Your membership is suspended because a required contribution is overdue. Pay it to restore your standing.'),
            ],
            self::REINSTATED => [
                __('Your membership is active again'),
                __('Your payment was verified and your suspension has been lifted.'),
            ],
            self::PROBATION_RESTARTED => [
                __('Your probation period has restarted'),
                __('A contribution was paid after its deadline, so a new probationary period starts from the payment date.'),
            ],
            self::REMOVED => [
                __('Your membership has been removed'),
                __('Sign in to see the details and the date you may reapply.'),
            ],
            default => [
                __('Your membership has been terminated'),
                __('Sign in to see the details, or contact Sisi Ni Ndugu support.'),
            ],
        };
    }
}
