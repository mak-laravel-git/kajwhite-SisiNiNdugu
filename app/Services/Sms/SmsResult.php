<?php

namespace App\Services\Sms;

final class SmsResult
{
    private function __construct(
        public readonly string $status,
        public readonly ?string $providerMessageId = null,
        public readonly ?string $error = null,
    ) {}

    public static function logged(): self
    {
        return new self('logged');
    }

    public static function sent(?string $providerMessageId): self
    {
        return new self('sent', $providerMessageId);
    }

    public static function failed(string $error): self
    {
        return new self('failed', error: $error);
    }
}
