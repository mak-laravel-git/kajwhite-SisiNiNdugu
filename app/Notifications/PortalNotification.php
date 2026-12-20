<?php

namespace App\Notifications;

use App\Channels\SmsChannel;
use App\Contracts\SmsNotification;
use App\Services\Sms\SmsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/**
 * An event a portal user is told about: saved for the bell in the portal, then
 * pushed to open pages and emailed through the queue.
 */
abstract class PortalNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public const CATEGORY_MEMBERSHIP = 'membership';

    public const CATEGORY_PAYMENTS = 'payments';

    public const CATEGORY_CAMPAIGNS = 'campaigns';

    public const CATEGORY_CLAIMS = 'claims';

    public const CATEGORY_GENERAL = 'general';

    public const CATEGORIES = [
        self::CATEGORY_MEMBERSHIP,
        self::CATEGORY_PAYMENTS,
        self::CATEGORY_CAMPAIGNS,
        self::CATEGORY_CLAIMS,
        self::CATEGORY_GENERAL,
    ];

    public int $tries = 3;

    public function __construct()
    {
        $this->afterCommit();
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $channels = ['database', 'broadcast', 'mail'];

        if ($this instanceof SmsNotification && $this->smsEvent($notifiable) !== null && SmsService::eventEnabled($this->smsEvent($notifiable))) {
            $channels[] = SmsChannel::class;
        }

        return $channels;
    }

    /**
     * The in-app copy is written straight away, so it does not depend on a
     * queue worker; the live push and the email wait in the queue.
     *
     * @return array<string, string>
     */
    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    /**
     * @return list<int>
     */
    public function backoff(): array
    {
        return [60, 300];
    }

    /**
     * The exception message can hold an address or a payload, so only its type
     * is logged.
     */
    public function failed(?Throwable $exception): void
    {
        Log::error('Notification delivery failed', [
            'notification' => class_basename($this),
            'exception' => $exception === null ? null : $exception::class,
        ]);
    }

    /**
     * @return array{category: string, title: string, message: string, url: string|null}
     */
    public function toArray(object $notifiable): array
    {
        return $this->portalData($notifiable);
    }

    /**
     * Only enough to announce it: an open page fetches the rest itself, and a
     * long message would exceed the websocket server's size limit. It is
     * already on the queue here, so it is not queued a second time.
     */
    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        $data = $this->portalData($notifiable);

        return (new BroadcastMessage([
            'category' => $data['category'],
            'title' => $data['title'],
        ]))->onConnection('sync');
    }

    /**
     * What the portal shows. Never passwords, tokens, reasons or notes that
     * belong to someone else.
     *
     * @return array{category: string, title: string, message: string, url: string|null}
     */
    abstract protected function portalData(object $notifiable): array;

    /**
     * Admin- or member-typed text must not turn into a link or HTML in an email.
     */
    protected function plain(string $text): string
    {
        return str_replace(['[', ']', '<', '>'], ['(', ')', '', ''], Str::squish($text));
    }
}
