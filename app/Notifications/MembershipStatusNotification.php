<?php

namespace App\Notifications;

use App\Contracts\SmsNotification;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Tells a member their membership status changed. Deliberately carries no
 * rejection or removal reasons and no claim details; those stay behind sign-in.
 */
class MembershipStatusNotification extends PortalNotification implements SmsNotification
{
    public const APPLICATION_RECEIVED = 'application_received';

    public const REAPPLICATION_RECEIVED = 'reapplication_received';

    public const INFO_REQUESTED = 'info_requested';

    public const APPROVED = 'approved';

    public const REJECTED = 'rejected';

    public const ELIGIBLE = 'eligible';

    public const SUSPENDED = 'suspended';

    public const REINSTATED = 'reinstated';

    public const PROBATION_RESTARTED = 'probation_restarted';

    public const REMOVED = 'removed';

    public const TERMINATED = 'terminated';

    public const REMOVED_FOR_FEE = 'removed_for_fee';

    /**
     * @param  string|null  $note  a question the admin wrote for the applicant
     */
    public function __construct(public string $event, public ?string $note = null)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        [$subject, $line] = $this->content();

        $message = (new MailMessage)
            ->subject($subject)
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($line);

        if ($this->note !== null) {
            $message->line($this->plain($this->note));
        }

        return $message->action(__('View your membership'), route('member.membership'));
    }

    public function smsEvent(object $notifiable): ?string
    {
        return match ($this->event) {
            self::SUSPENDED => 'account_suspended',
            self::REMOVED, self::TERMINATED, self::REMOVED_FOR_FEE => 'account_removed',
            default => null,
        };
    }

    public function toSms(object $notifiable): string
    {
        $url = route('member.membership');

        return match ($this->event) {
            self::SUSPENDED => __('SNN: Your membership is suspended because a required payment is overdue. Pay it to restore your standing: :url', ['url' => $url]),
            self::REMOVED_FOR_FEE => __('SNN: Your membership was permanently removed because the annual fee was not paid. Contact Sisi Ni Ndugu if you want to return.'),
            default => __('SNN: Your membership status changed. Sign in to see the details: :url', ['url' => $url]),
        };
    }

    protected function portalData(object $notifiable): array
    {
        [$subject, $line] = $this->content();

        return [
            'category' => self::CATEGORY_MEMBERSHIP,
            'title' => $subject,
            'message' => $this->note === null ? $line : $line.' '.$this->note,
            'url' => route('member.membership', absolute: false),
        ];
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function content(): array
    {
        return match ($this->event) {
            self::APPLICATION_RECEIVED => [
                __('We received your membership application'),
                __('Your application is pending approval. Pay the annual membership fee so it can be reviewed.'),
            ],
            self::REAPPLICATION_RECEIVED => [
                __('We received your reapplication'),
                __('Your reapplication is pending approval. Pay the annual membership fee so it can be reviewed.'),
            ],
            self::INFO_REQUESTED => [
                __('We need more information about your application'),
                __('Please contact Sisi Ni Ndugu with the following:'),
            ],
            self::APPROVED => [
                __('Your membership is approved'),
                __('Welcome. Your membership is approved and your probationary period has started.'),
            ],
            self::REJECTED => [
                __('Update on your membership application'),
                __('Your application was not approved. Sign in to see the details.'),
            ],
            self::ELIGIBLE => [
                __('You are now an eligible member'),
                __('Your probationary period is complete and your membership is eligible.'),
            ],
            self::SUSPENDED => [
                __('Your membership is suspended'),
                __('Your membership is suspended because a required payment is overdue. Pay it to restore your standing.'),
            ],
            self::REINSTATED => [
                __('Your membership is active again'),
                __('Your payment was verified and your suspension has been lifted.'),
            ],
            self::PROBATION_RESTARTED => [
                __('Your probation period has restarted'),
                __('A payment was made after its deadline, so a new probationary period starts from the payment date.'),
            ],
            self::REMOVED => [
                __('Your membership has been removed'),
                __('Sign in to see the details and the date you may reapply.'),
            ],
            self::REMOVED_FOR_FEE => [
                __('Your membership has been permanently removed'),
                __('The annual membership fee was not paid. Contact Sisi Ni Ndugu if you want to return.'),
            ],
            default => [
                __('Your membership has been terminated'),
                __('Sign in to see the details, or contact Sisi Ni Ndugu support.'),
            ],
        };
    }
}
