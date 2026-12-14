<?php

use App\Enums\AnnouncementStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Announcement;
use App\Models\Campaign;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AnnouncementPublishedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();
    Storage::fake(Announcement::DISK);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function announcementReader(string $state = 'probationary'): User
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);
    MemberProfile::factory()->{$state}()->create(['user_id' => $user->id]);

    return $user;
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function announcementForm(array $overrides = []): array
{
    return [
        'title' => 'In Loving Memory of Asha',
        'deceasedName' => 'Asha Juma',
        'dateOfDeath' => now()->subDays(2)->toDateString(),
        'description' => 'With sorrow we announce the passing of Asha Juma.',
        ...$overrides,
    ];
}

test('a new announcement is a draft that only admins can see', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.announcements.store'), announcementForm([
            'photo' => UploadedFile::fake()->image('asha.jpg'),
        ]));

    $announcement = Announcement::sole();

    expect($announcement->status)->toBe(AnnouncementStatusEnum::DRAFT);
    Storage::disk(Announcement::DISK)->assertExists($announcement->photo_path);

    $this->get(route('public.announcements.photo', $announcement))->assertOk();
    $this->get(route('admin.announcements.preview', $announcement))
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/announcements/show')
            ->where('preview', true));

    auth()->logout();

    $this->get(route('public.announcements.show', $announcement))->assertNotFound();
    $this->get(route('public.announcements.photo', $announcement))->assertNotFound();
    $this->get(route('public.announcements.index'))
        ->assertInertia(fn (Assert $page) => $page->has('announcements', 0));

    $member = announcementReader();

    $this->actingAs($member)->get(route('member.announcements.show', $announcement))->assertNotFound();
    $this->actingAs($member)->get(route('public.announcements.photo', $announcement))->assertNotFound();
    $this->actingAs($member)->get(route('admin.announcements.preview', $announcement))->assertForbidden();
    $this->actingAs($member)->post(route('admin.announcements.publish', $announcement))->assertForbidden();

    Notification::assertNothingSent();
});

test('publishing shows it everywhere and emails current members once', function () {
    $active = announcementReader();
    $suspended = announcementReader('suspended');
    $removed = announcementReader('removed');
    $pending = announcementReader();
    $pending->memberProfile->update(['membership_status' => MembershipStatusEnum::PENDING_APPROVAL]);
    $announcement = Announcement::factory()->create();

    $this->actingAs($this->admin)->post(route('admin.announcements.publish', $announcement));
    $publishedAt = $announcement->fresh()->published_at;

    expect($announcement->fresh()->status)->toBe(AnnouncementStatusEnum::PUBLISHED);
    Notification::assertSentTo([$active, $suspended], AnnouncementPublishedNotification::class);
    Notification::assertNotSentTo([$removed, $pending, $this->admin], AnnouncementPublishedNotification::class);

    auth()->logout();

    foreach (['public.announcements.index', 'home'] as $route) {
        $this->get(route($route))
            ->assertInertia(fn (Assert $page) => $page->where('announcements.0.id', (string) $announcement->id));
    }

    $this->get(route('public.announcements.show', $announcement))->assertOk();

    foreach (['member.announcements.index' => 'announcements.0.id', 'member.dashboard' => 'recentAnnouncements.0.id'] as $route => $key) {
        $this->actingAs($active)->get(route($route))
            ->assertInertia(fn (Assert $page) => $page->where($key, (string) $announcement->id));
    }

    $this->actingAs($pending)->get(route('member.announcements.show', $announcement))
        ->assertRedirect(route('member.dashboard'));
    $this->actingAs($pending)->get(route('member.dashboard'))
        ->assertInertia(fn (Assert $page) => $page->has('recentAnnouncements', 0));

    // Correct and publish again: same date, no second email.
    $this->actingAs($this->admin)->post(route('admin.announcements.unpublish', $announcement));
    $this->travel(1)->days();
    $this->actingAs($this->admin)->post(route('admin.announcements.publish', $announcement));

    expect($announcement->fresh()->published_at->equalTo($publishedAt))->toBeTrue();
    Notification::assertSentToTimes($active, AnnouncementPublishedNotification::class, 1);
});

test('an archived announcement is hidden until restored', function () {
    $announcement = Announcement::factory()->published()->create();

    $this->actingAs($this->admin)->post(route('admin.announcements.archive', $announcement));
    auth()->logout();
    $this->get(route('public.announcements.show', $announcement))->assertNotFound();

    // It cannot jump straight from the archive to the website.
    $this->actingAs($this->admin)->post(route('admin.announcements.publish', $announcement));
    expect($announcement->fresh()->status)->toBe(AnnouncementStatusEnum::ARCHIVED);

    $this->actingAs($this->admin)->post(route('admin.announcements.unpublish', $announcement));
    expect($announcement->fresh()->status)->toBe(AnnouncementStatusEnum::DRAFT);
});

test('editing replaces and removes the photo', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.announcements.store'), announcementForm([
            'photo' => UploadedFile::fake()->image('first.jpg'),
        ]));

    $announcement = Announcement::sole();
    $first = $announcement->photo_path;

    $this->put(route('admin.announcements.update', $announcement), announcementForm(['title' => 'New title']));
    expect($announcement->fresh()->photo_path)->toBe($first)
        ->and($announcement->fresh()->title)->toBe('New title');

    $this->put(route('admin.announcements.update', $announcement), announcementForm([
        'photo' => UploadedFile::fake()->image('second.png'),
    ]));
    $second = $announcement->fresh()->photo_path;

    expect($second)->not->toBe($first);
    Storage::disk(Announcement::DISK)->assertMissing($first);

    $this->put(route('admin.announcements.update', $announcement), announcementForm(['removePhoto' => true]));

    expect($announcement->fresh()->photo_path)->toBeNull();
    Storage::disk(Announcement::DISK)->assertMissing($second);
});

test('invalid details are rejected', function () {
    $draftCampaign = Campaign::factory()->create(['status' => 'draft']);

    $this->actingAs($this->admin)
        ->post(route('admin.announcements.store'), [
            'title' => '',
            'deceasedName' => '',
            'description' => '',
            'dateOfDeath' => now()->addDay()->toDateString(),
            'campaignId' => (string) $draftCampaign->id,
            'photo' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf'),
        ])
        ->assertSessionHasErrors(['title', 'deceasedName', 'description', 'dateOfDeath', 'campaignId', 'photo']);

    $this->post(route('admin.announcements.store'), announcementForm([
        'photo' => UploadedFile::fake()->image('big.jpg')->size(6000),
    ]))->assertSessionHasErrors('photo');

    expect(Announcement::count())->toBe(0);
});

test('a campaign is linked only for readers who may open it', function () {
    $campaign = Campaign::factory()->create(['status' => 'published', 'visibility' => 'members_only']);
    $announcement = Announcement::factory()->published()->create(['campaign_id' => $campaign->id]);

    $this->get(route('public.announcements.show', $announcement))
        ->assertInertia(fn (Assert $page) => $page->where('announcement.campaign', null));

    $this->actingAs(announcementReader())
        ->get(route('member.announcements.show', $announcement))
        ->assertInertia(fn (Assert $page) => $page->where('announcement.campaign.id', (string) $campaign->id));

    $campaign->update(['visibility' => 'public']);
    auth()->logout();

    $this->get(route('public.announcements.show', $announcement))
        ->assertInertia(fn (Assert $page) => $page->where('announcement.campaign.id', (string) $campaign->id));
});

test('lists can be searched and filtered', function () {
    Announcement::factory()->published()->create(['deceased_name' => 'Neema Said', 'title' => 'Memory of Neema']);
    Announcement::factory()->create(['deceased_name' => 'Baraka Ali', 'title' => 'Memory of Baraka']);

    $this->get(route('public.announcements.index', ['search' => 'Baraka']))
        ->assertInertia(fn (Assert $page) => $page->has('announcements', 0));
    $this->get(route('public.announcements.index', ['search' => 'Neema']))
        ->assertInertia(fn (Assert $page) => $page->has('announcements', 1));

    $this->actingAs($this->admin)
        ->get(route('admin.announcements.index', ['status' => 'draft']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.deceasedName', 'Baraka Ali'));
});
