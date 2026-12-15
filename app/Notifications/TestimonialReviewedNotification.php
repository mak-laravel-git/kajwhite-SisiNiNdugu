<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;

class TestimonialReviewedNotification extends PortalNotification
{
    public function __construct(public bool $approved)
    {
        parent::__construct();
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject())
            ->greeting(__('Hello :name', ['name' => $notifiable->name]))
            ->line($this->line())
            ->action(__('View your testimonials'), route('member.testimonials.index'));
    }

    protected function portalData(object $notifiable): array
    {
        return [
            'category' => self::CATEGORY_GENERAL,
            'title' => $this->subject(),
            'message' => $this->line(),
            'url' => route('member.testimonials.index', absolute: false),
        ];
    }

    private function subject(): string
    {
        return $this->approved
            ? __('Your testimonial is published')
            : __('Update on your testimonial');
    }

    private function line(): string
    {
        return $this->approved
            ? __('Thank you. Your testimonial was approved and now appears on our website.')
            : __('Your testimonial was not approved. Sign in to see the details.');
    }
}
