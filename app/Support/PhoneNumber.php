<?php

namespace App\Support;

/**
 * Cleans and checks member phone numbers. US numbers are stored as
 * "+1 202-555-1234"; numbers from elsewhere as "+<digits>". Removing every
 * non-digit gives the E.164 form an SMS gateway needs.
 */
class PhoneNumber
{
    /**
     * @return string|null the tidy number, or null when it is not a valid phone number
     */
    public static function normalize(?string $value): ?string
    {
        $value = trim((string) $value);

        if ($value === '' || preg_match('/^\+?[0-9\s().\-]+$/', $value) !== 1) {
            return null;
        }

        $digits = preg_replace('/\D/', '', $value) ?? '';
        $international = str_starts_with($value, '+');

        if (! $international || str_starts_with($digits, '1')) {
            $national = strlen($digits) === 11 && str_starts_with($digits, '1') ? substr($digits, 1) : $digits;

            if (strlen($national) === 10 && $national[0] >= '2' && $national[3] >= '2') {
                return sprintf('+1 %s-%s-%s', substr($national, 0, 3), substr($national, 3, 3), substr($national, 6));
            }

            if (! $international) {
                return null;
            }
        }

        return strlen($digits) >= 8 && strlen($digits) <= 15 ? '+'.$digits : null;
    }

    /**
     * The number as a gateway wants it: "+" and digits only.
     */
    public static function e164(?string $value): ?string
    {
        $tidy = self::normalize($value);

        return $tidy === null ? null : '+'.preg_replace('/\D/', '', $tidy);
    }

    public static function isValid(?string $value): bool
    {
        return self::normalize($value) !== null;
    }
}
