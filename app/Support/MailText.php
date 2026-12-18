<?php

namespace App\Support;

/**
 * Makes text typed by someone else safe to place in a markdown email body: it
 * shows exactly as typed, with no links, markup or formatting taking effect.
 */
class MailText
{
    public static function literal(string $text): string
    {
        $escaped = preg_replace('/[[:punct:]]/', '\\\\$0', trim($text)) ?? '';

        return preg_replace("/\r\n|\r|\n/", "  \n", $escaped) ?? '';
    }
}
