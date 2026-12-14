<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TestimonialReviewedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public bool $approved)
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
        return (new MailMessage)
            ->subject($this->approved
                ? __('Your testimonial is published')
                : __('Update on your testimonial'))
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->approved
                ? __('Thank you. Your testimonial was approved and now appears on our website.')
                : __('Your testimonial was not approved. Sign in to see the details.'))
            ->action(__('View your testimonials'), route('member.testimonials.index'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return ['approved' => $this->approved];
    }
}
