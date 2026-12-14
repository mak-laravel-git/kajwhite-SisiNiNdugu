<?php

it('renders the dark class on the first paint when dark mode is chosen', function () {
    $this->withUnencryptedCookie('appearance', 'dark')
        ->get(route('public.contact'))
        ->assertOk()
        ->assertSee('class="dark"', escape: false);
});

it('leaves the dark class off for light and system appearance', function (string $appearance) {
    $this->withUnencryptedCookie('appearance', $appearance)
        ->get(route('public.contact'))
        ->assertOk()
        ->assertDontSee('class="dark"', escape: false);
})->with(['light', 'system']);
