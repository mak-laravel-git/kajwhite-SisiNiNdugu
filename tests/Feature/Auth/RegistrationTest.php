<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Fortify\Features;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register', function () {
    $response = $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
        'phone' => '+1 202-555-0100',
        'country' => 'USA',
        'state' => 'Virginia',
        'city' => 'Arlington',
        'next_of_kin' => ['name' => 'Kin Person', 'relationship' => 'Sister', 'phone' => '+1 202-555-0101'],
        'accept_privacy' => true,
        'accept_terms' => true,
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('member.dashboard', absolute: false));
});
