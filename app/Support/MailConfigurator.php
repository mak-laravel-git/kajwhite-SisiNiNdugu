<?php

namespace App\Support;

use App\Services\SettingsService;
use Illuminate\Support\Facades\Mail;

/**
 * Applies the SMTP settings saved in the admin panel on top of the server's
 * mail configuration. Called before every mail notification, so both web
 * requests and queue workers use the current values. If the saved account
 * fails, the server's own SMTP settings are tried (see FallbackSmtpTransport).
 */
class MailConfigurator
{
    /** @var array{default: mixed, smtp: mixed, from: mixed}|null */
    private ?array $original = null;

    private ?string $applied = null;

    public function __construct(private SettingsService $settings) {}

    /**
     * @param  bool  $allowFallback  false to see the saved settings' own errors
     */
    public function apply(bool $allowFallback = true): void
    {
        $this->original ??= [
            'default' => config('mail.default'),
            'smtp' => config('mail.mailers.smtp'),
            'from' => config('mail.from'),
        ];

        $smtp = $this->settings->smtp();
        $fingerprint = hash('sha256', serialize([$smtp, $allowFallback]));

        if ($fingerprint === $this->applied) {
            return;
        }

        $server = $this->serverMailer();
        $useFallback = $allowFallback && $server !== null;

        config($smtp === null ? [
            'mail.default' => $this->original['default'],
            'mail.mailers.smtp' => $this->original['smtp'],
            'mail.from' => $this->original['from'],
        ] : [
            'mail.default' => 'smtp',
            'mail.mailers.smtp' => [
                ...(array) $this->original['smtp'],
                'transport' => $useFallback ? 'smtp-with-fallback' : 'smtp',
                'fallback_from' => $this->original['from'],
                'url' => null,
                'scheme' => $smtp['encryption'] === 'ssl' ? 'smtps' : 'smtp',
                'host' => $smtp['host'],
                'port' => $smtp['port'],
                'username' => $smtp['username'],
                'password' => $smtp['password'],
                'timeout' => 15,
            ],
            'mail.mailers.server_default' => $server,
            'mail.from' => ['address' => $smtp['fromAddress'], 'name' => $smtp['fromName']],
        ]);

        Mail::purge('smtp');
        Mail::purge('server_default');

        $this->applied = $fingerprint;
    }

    /**
     * The server's default mailer, but only when it really delivers over SMTP:
     * falling back to "log" or "array" would report unsent mail as sent.
     *
     * @return array<string, mixed>|null
     */
    private function serverMailer(): ?array
    {
        $mailer = $this->original['default'] === 'smtp'
            ? $this->original['smtp']
            : config("mail.mailers.{$this->original['default']}");

        return ($mailer['transport'] ?? null) === 'smtp' ? $mailer : null;
    }
}
