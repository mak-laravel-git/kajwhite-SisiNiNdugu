<?php

namespace App\Concerns;

use Closure;

/**
 * Validation for the family's Zelle details. Zelle needs only a US phone
 * number or an email address, so no account or routing number is collected.
 */
trait ClaimPaymentDetailRules
{
    /** @var list<string> */
    public const ZELLE_QR_MIMES = ['jpg', 'jpeg', 'png', 'webp'];

    public const ZELLE_QR_MAX_KB = 5120;

    /**
     * @param  array<int, mixed>  $presence  applied to the holder name and Zelle contact
     * @param  array<int, mixed>  $extraPresence  applied to the bank name and relationship
     * @return array<string, array<int, mixed>>
     */
    protected function paymentDetailRules(array $presence, array $extraPresence): array
    {
        return [
            'zelleHolderName' => [...$presence, 'string', 'max:255'],
            'zelleContact' => [...$presence, 'string', 'max:255', $this->zelleContactRule()],
            'zelleBankName' => [...$extraPresence, 'string', 'max:255'],
            'zelleRelationship' => [...$extraPresence, 'string', 'max:100'],
            'zelleNote' => ['nullable', 'string', 'max:1000'],
            'zelleQr' => ['nullable', 'file', 'mimes:'.implode(',', self::ZELLE_QR_MIMES), 'max:'.self::ZELLE_QR_MAX_KB],
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function paymentDetailMessages(): array
    {
        return [
            'zelleHolderName.required' => 'Enter the name on the Zelle account.',
            'zelleHolderName.required_with' => 'Enter the name on the Zelle account.',
            'zelleContact.required' => 'Enter the Zelle email or US phone number.',
            'zelleContact.required_with' => 'Enter the Zelle email or US phone number.',
            'zelleBankName.required' => 'Enter the bank the Zelle account belongs to.',
            'zelleRelationship.required' => 'Say how the account holder is related to the deceased.',
            'zelleQr.mimes' => 'The Zelle QR code must be a JPG, PNG or WEBP image.',
            'zelleQr.max' => 'The Zelle QR code must be '.(self::ZELLE_QR_MAX_KB / 1024).' MB or smaller.',
        ];
    }

    private function zelleContactRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            $value = (string) $value;

            if (filter_var($value, FILTER_VALIDATE_EMAIL) !== false) {
                return;
            }

            $digits = (string) preg_replace('/\D/', '', $value);

            if (preg_match('/^\+?[\d\s().-]+$/', $value) === 1
                && (strlen($digits) === 10 || (strlen($digits) === 11 && str_starts_with($digits, '1')))) {
                return;
            }

            $fail('Enter a valid email address or a 10-digit US phone number.');
        };
    }
}
