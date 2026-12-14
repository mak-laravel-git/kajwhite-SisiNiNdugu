<?php

namespace App\Support;

use Illuminate\Support\Facades\Log;
use Symfony\Component\Mailer\Envelope;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\RawMessage;

/**
 * Sends with the SMTP account saved in the admin panel and, only if that
 * fails, sends the same email with the server's own (.env) mail settings.
 */
class FallbackSmtpTransport implements TransportInterface
{
    public function __construct(
        private TransportInterface $primary,
        private TransportInterface $fallback,
        private Address $fallbackFrom,
    ) {}

    public function send(RawMessage $message, ?Envelope $envelope = null): ?SentMessage
    {
        try {
            return $this->primary->send($message, $envelope);
        } catch (TransportExceptionInterface $exception) {
            Log::warning('The SMTP settings saved in the admin panel failed, using the server default.', [
                'error' => $exception->getMessage(),
            ]);

            // Many SMTP servers refuse a sender that is not their own account.
            if ($message instanceof Email) {
                $message = (clone $message)->from($this->fallbackFrom);
            }

            // No envelope: it is rebuilt from the message with the new sender.
            return $this->fallback->send($message);
        }
    }

    public function __toString(): string
    {
        return 'smtp-with-fallback';
    }
}
