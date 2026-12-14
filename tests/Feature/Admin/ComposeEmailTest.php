<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\ComposedEmailNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
    $this->eligible = MemberProfile::factory()->eligible()->create()->user;
    $this->probationary = MemberProfile::factory()->probationary()->create()->user;
    $this->suspended = MemberProfile::factory()->suspended()->create()->user;
    $this->applicant = MemberProfile::factory()->create()->user;
    $this->applicant->assignRole(RoleEnum::USER->value);
});

test('a composed email reaches only the chosen group', function (string $group, array $expected) {
    $this->actingAs($this->admin)
        ->post(route('admin.email-notifications.compose.store'), [
            'group' => $group,
            'subject' => 'Meeting',
            'body' => 'See you Saturday.',
        ])
        ->assertRedirect(route('admin.email-notifications.index'));

    foreach (['admin', 'eligible', 'probationary', 'suspended', 'applicant'] as $who) {
        in_array($who, $expected, true)
            ? Notification::assertSentTo($this->{$who}, ComposedEmailNotification::class)
            : Notification::assertNotSentTo($this->{$who}, ComposedEmailNotification::class);
    }
})->with([
    'all members' => ['all_members', ['eligible', 'probationary', 'suspended']],
    'eligible' => ['eligible', ['eligible']],
    'probationary' => ['probationary', ['probationary']],
    'suspended' => ['suspended', ['suspended']],
    'admins' => ['admins', ['admin']],
]);

test('compose shows how many people each group has and validates input', function () {
    $this->actingAs($this->admin)->get(route('admin.email-notifications.compose'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.0.count', 3)
            ->where('groups.1.count', 1));

    $this->actingAs($this->admin)
        ->post(route('admin.email-notifications.compose.store'), ['group' => 'everyone', 'subject' => '', 'body' => ''])
        ->assertSessionHasErrors(['group', 'subject', 'body']);
});

test('members cannot compose emails', function () {
    $this->actingAs($this->applicant)
        ->post(route('admin.email-notifications.compose.store'), [])
        ->assertForbidden();
});
