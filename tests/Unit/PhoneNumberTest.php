<?php

use App\Support\PhoneNumber;

it('normalizes valid phone numbers', function (string $input, string $expected) {
    expect(PhoneNumber::normalize($input))->toBe($expected)
        ->and(PhoneNumber::isValid($input))->toBeTrue();
})->with([
    'ten digits' => ['2025553000', '+1 202-555-3000'],
    'brackets and dashes' => ['(202) 555-3000', '+1 202-555-3000'],
    'already tidy' => ['+1 202-555-3000', '+1 202-555-3000'],
    'leading one' => ['1-202-555-3000', '+1 202-555-3000'],
    'dots' => ['202.555.3000', '+1 202-555-3000'],
    'tanzania' => ['+255 712 345 678', '+255712345678'],
]);

it('rejects text that is not a phone number', function (?string $input) {
    expect(PhoneNumber::normalize($input))->toBeNull()
        ->and(PhoneNumber::isValid($input))->toBeFalse();
})->with([
    'too short' => ['555'],
    'letters' => ['abcdefghij'],
    'five digits' => ['12345'],
    'blank' => [''],
    'null' => [null],
    'area code starts with 0' => ['0125553000'],
    'international too short' => ['+25571'],
    'mixed text' => ['call me 2025553000'],
]);
