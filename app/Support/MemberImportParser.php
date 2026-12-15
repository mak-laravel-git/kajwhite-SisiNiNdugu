<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use PhpOffice\PhpSpreadsheet\Shared\Date as SpreadsheetDate;
use Throwable;

/**
 * Turns the loose cell values of the member spreadsheet into clean values.
 * Nothing is invented: what cannot be read comes back empty.
 */
final class MemberImportParser
{
    /** @var list<string> */
    private const EMPTY_WORDS = ['', 'n/a', 'na', 'none', 'null', 'nil', '-', '--', 'no', 'unknown', 'not applicable'];

    private const STATE_PATTERN = '/(?:^|[\s,])(washington,?\s*d\.?\s*c\.?|district of columbia|d\.?\s*c\.?|maryland|md|virginia|va)\.?(?:\s+\d{5}(?:-\d{4})?)?\s*$/i';

    /**
     * Header text reduced to lowercase letters and digits.
     */
    public static function headerKey(mixed $header): string
    {
        return (string) preg_replace('/[^a-z0-9]+/', '', strtolower((string) $header));
    }

    /**
     * A cell as trimmed text; whole numbers lose their ".0".
     */
    public static function text(mixed $value): string
    {
        if (is_float($value) && floor($value) === $value) {
            $value = (int) $value;
        }

        return trim((string) $value);
    }

    /**
     * Blank and "N/A"-style values become null.
     */
    public static function present(mixed $value): ?string
    {
        $text = self::text($value);

        return in_array(strtolower($text), self::EMPTY_WORDS, true) ? null : $text;
    }

    /**
     * The membership number as a positive whole number, or null when it is not one.
     */
    public static function membershipNumber(mixed $value): ?int
    {
        $text = self::text($value);

        if (preg_match('/^\d{1,9}$/', $text) !== 1 || (int) $text < 1) {
            return null;
        }

        return (int) $text;
    }

    /**
     * One cell holding one or several names: "Ann, Beth and Carl".
     *
     * @return list<string>
     */
    public static function names(mixed $value): array
    {
        $text = self::text($value);

        if ($text === '') {
            return [];
        }

        $parts = preg_split('/\s*(?:,|;|\/|\+|&|\R|\band\b)\s*/i', (string) preg_replace('/\bn\/a\b/i', '', $text)) ?: [];

        return array_values(array_unique(array_filter(
            array_map(self::present(...), $parts),
            fn (?string $name): bool => $name !== null,
        )));
    }

    /**
     * Split "Silver Spring, MD" into city and DMV state. When no state can be
     * read, the whole text is kept as the city and the state stays empty.
     *
     * @return array{city: ?string, state: ?string}
     */
    public static function address(mixed $value): array
    {
        $text = self::present($value);

        if ($text === null) {
            return ['city' => null, 'state' => null];
        }

        if (preg_match(self::STATE_PATTERN, $text, $match, PREG_OFFSET_CAPTURE) !== 1) {
            return ['city' => $text, 'state' => null];
        }

        $token = strtolower((string) preg_replace('/[^a-z]/i', '', $match[1][0]));
        $state = match (true) {
            str_contains($token, 'dc'), $token === 'districtofcolumbia' => 'District of Columbia',
            in_array($token, ['md', 'maryland'], true) => 'Maryland',
            default => 'Virginia',
        };
        $city = trim(substr($text, 0, $match[0][1]), " \t,");

        if ($city === '' && $state === 'District of Columbia') {
            $city = 'Washington';
        }

        return ['city' => $city !== '' ? $city : null, 'state' => $state];
    }

    /**
     * "$1,200.50" or 1200.5 in whole cents; null when blank or unreadable.
     */
    public static function cents(mixed $value): ?int
    {
        $text = self::present(str_replace(['$', ',', ' '], '', self::text($value)));

        if ($text === null || ! is_numeric($text) || (float) $text < 0) {
            return null;
        }

        return (int) round((float) $text * 100);
    }

    /**
     * A sheet date (Excel serial number or text) as a day, never in the future.
     */
    public static function date(mixed $value): ?CarbonImmutable
    {
        $text = self::text($value);

        if ($text === '') {
            return null;
        }

        try {
            $date = is_numeric($text) && (float) $text > 20000
                ? CarbonImmutable::instance(SpreadsheetDate::excelToDateTimeObject((float) $text))
                : CarbonImmutable::parse($text);
        } catch (Throwable) {
            return null;
        }

        return $date->isFuture() ? null : $date->startOfDay();
    }
}
