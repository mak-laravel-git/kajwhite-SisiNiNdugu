<?php

namespace App\Support;

use Symfony\Component\HttpFoundation\StreamedResponse;

final class CsvExport
{
    /**
     * @param  list<string>  $headers
     * @param  iterable<int, array<int, string>>  $rows
     */
    public static function download(string $filename, array $headers, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($headers, $rows): void {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, $headers, escape: '');

            foreach ($rows as $row) {
                fputcsv($handle, array_map(self::escapeFormula(...), $row), escape: '');
            }

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    /**
     * Stop spreadsheet apps from running a member-supplied value as a formula.
     */
    private static function escapeFormula(string $value): string
    {
        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
