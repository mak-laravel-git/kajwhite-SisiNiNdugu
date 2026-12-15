<?php

use App\Support\MemberImportParser as Parse;

test('addresses split into city and DMV state', function (string $input, ?string $city, ?string $state) {
    expect(Parse::address($input))->toBe(['city' => $city, 'state' => $state]);
})->with([
    ['Silver Spring, MD', 'Silver Spring', 'Maryland'],
    ['Silver Spring MD', 'Silver Spring', 'Maryland'],
    ['Arlington, Virginia 22201', 'Arlington', 'Virginia'],
    ['Washington DC', 'Washington', 'District of Columbia'],
    ['Washington, D.C.', 'Washington', 'District of Columbia'],
    ['Dallas, TX', 'Dallas, TX', null],
    ['N/A', null, null],
]);

test('name cells split into a clean list', function () {
    expect(Parse::names('Ann, Beth and Carl; N/A / none'))->toBe(['Ann', 'Beth', 'Carl'])
        ->and(Parse::names('Anderson'))->toBe(['Anderson'])
        ->and(Parse::names(''))->toBe([])
        ->and(Parse::names('N/A'))->toBe([]);
});

test('money becomes whole cents and anything unreadable is empty', function () {
    expect(Parse::cents('$1,250.50'))->toBe(125050)
        ->and(Parse::cents(40))->toBe(4000)
        ->and(Parse::cents('0'))->toBe(0)
        ->and(Parse::cents(''))->toBeNull()
        ->and(Parse::cents('abc'))->toBeNull()
        ->and(Parse::cents('-5'))->toBeNull();
});

test('membership numbers must be positive whole numbers', function () {
    expect(Parse::membershipNumber('12'))->toBe(12)
        ->and(Parse::membershipNumber(12.0))->toBe(12)
        ->and(Parse::membershipNumber('12.5'))->toBeNull()
        ->and(Parse::membershipNumber('0'))->toBeNull()
        ->and(Parse::membershipNumber('x1'))->toBeNull();
});

test('dates read text and excel serials, never the future', function () {
    expect(Parse::date('12/01/2025 10:00:00')?->toDateString())->toBe('2025-12-01')
        ->and(Parse::date(45992)?->toDateString())->toBe('2025-12-01')
        ->and(Parse::date('2999-01-01'))->toBeNull()
        ->and(Parse::date('not a date'))->toBeNull();
});
