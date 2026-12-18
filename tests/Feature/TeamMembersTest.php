<?php

use App\Enums\RoleEnum;
use App\Enums\TeamSectionEnum;
use App\Models\AdminActivity;
use App\Models\TeamMember;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\TeamMemberSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function teamAdmin(): User
{
    test()->seed([PermissionSeeder::class, RoleSeeder::class]);
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    return $admin;
}

function teamPayload(array $overrides = []): array
{
    return [
        'section' => 'community_support',
        'name' => 'Jane Example',
        'role' => '',
        'headline' => '',
        'bio' => '',
        'quote' => '',
        'focusAreas' => '',
        'sortOrder' => 4,
        'isPublished' => true,
        ...$overrides,
    ];
}

test('the seeder adds the founders and the three community support members, and is safe to repeat', function () {
    $this->seed(TeamMemberSeeder::class);
    TeamMember::where('slug', 'betty-lulandala')->update(['role' => 'Edited by admin']);
    $this->seed(TeamMemberSeeder::class);

    expect(TeamMember::count())->toBe(5)
        ->and(TeamMember::where('section', 'founder')->orderBy('sort_order')->pluck('name')->all())
        ->toBe(['Khadija Gibson-White', 'Omby Nyongole'])
        ->and(TeamMember::where('section', 'community_support')->orderBy('sort_order')->pluck('name')->all())
        ->toBe(['Betty Lulandala', 'Mkamiti Williams', 'Anna Makoye'])
        ->and(TeamMember::where('slug', 'betty-lulandala')->first()->role)->toBe('Edited by admin')
        ->and(TeamMember::where('slug', 'betty-lulandala')->first()->hasProfile())->toBeFalse();
});

test('the about page lists both sections in order and hides unpublished members', function () {
    $this->seed(TeamMemberSeeder::class);
    TeamMember::where('slug', 'anna-makoye')->update(['is_published' => false]);

    $this->get(route('public.about'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/about')
            ->where('founders.0.name', 'Khadija Gibson-White')
            ->where('founders.1.name', 'Omby Nyongole')
            ->where('founders.0.photoUrl', '/images/co-founder/Khadija-Gibson-White.png')
            ->has('communitySupport', 2)
            ->where('communitySupport.0.name', 'Betty Lulandala')
            ->where('communitySupport.0.hasProfile', false)
            ->where('communitySupport.0.initials', 'BL')
            ->where('communitySupport.1.name', 'Mkamiti Williams'));
});

test('a profile page opens only for a published member with a biography', function () {
    $this->seed(TeamMemberSeeder::class);

    $this->get(route('public.founders.show', 'omby-nyongole'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/founders/show')
            ->where('member.name', 'Omby Nyongole')
            ->has('others', 1));

    $this->get(route('public.founders.show', 'betty-lulandala'))->assertNotFound();
    $this->get(route('public.founders.show', 'nobody'))->assertNotFound();

    TeamMember::where('slug', 'omby-nyongole')->update(['is_published' => false]);
    $this->get(route('public.founders.show', 'omby-nyongole'))->assertNotFound();
});

test('a member with a bio added from admin gets a profile page', function () {
    TeamMember::factory()->withBio()->create(['slug' => 'with-bio']);

    $this->get(route('public.founders.show', 'with-bio'))->assertOk();
});

test('an uploaded photo is served publicly, a hidden member photo is not', function () {
    Storage::fake(TeamMember::DISK);
    Storage::disk(TeamMember::DISK)->put('team/p.png', 'img');
    $shown = TeamMember::factory()->create(['photo_path' => 'team/p.png']);
    $hidden = TeamMember::factory()->unpublished()->create(['photo_path' => 'team/p.png']);

    $this->get(route('public.team.photo', $shown))->assertOk();
    $this->get(route('public.team.photo', $hidden))->assertNotFound();
});

test('admin can add a member without a bio or photo', function () {
    $admin = teamAdmin();

    $this->actingAs($admin)->post(route('admin.team-members.store'), teamPayload())
        ->assertRedirect(route('admin.team-members.index'));

    $member = TeamMember::where('name', 'Jane Example')->firstOrFail();
    expect($member->slug)->toBe('jane-example')
        ->and($member->section)->toBe(TeamSectionEnum::COMMUNITY_SUPPORT)
        ->and($member->bio)->toBeNull()
        ->and($member->sort_order)->toBe(4)
        ->and(AdminActivity::where('action', 'Added team member')->count())->toBe(1);
});

test('admin can add a member with a photo, bio paragraphs and focus areas', function () {
    Storage::fake(TeamMember::DISK);
    $admin = teamAdmin();

    $this->actingAs($admin)->post(route('admin.team-members.store'), teamPayload([
        'name' => 'Jane Example',
        'bio' => "First paragraph.\n\nSecond paragraph.",
        'focusAreas' => "One\nTwo",
        'photo' => UploadedFile::fake()->image('p.jpg'),
    ]))->assertRedirect();

    $member = TeamMember::firstWhere('slug', 'jane-example');
    expect($member->bio)->toBe(['First paragraph.', 'Second paragraph.'])
        ->and($member->focus_areas)->toBe(['One', 'Two'])
        ->and($member->photo_path)->not->toBeNull();
    Storage::disk(TeamMember::DISK)->assertExists($member->photo_path);
});

test('a duplicate name gets its own slug', function () {
    $admin = teamAdmin();
    TeamMember::factory()->create(['slug' => 'jane-example']);

    $this->actingAs($admin)->post(route('admin.team-members.store'), teamPayload())->assertRedirect();

    expect(TeamMember::where('slug', 'jane-example-2')->exists())->toBeTrue();
});

test('admin can edit a member, replace and remove the photo', function () {
    Storage::fake(TeamMember::DISK);
    $admin = teamAdmin();
    $member = TeamMember::factory()->create(['name' => 'Old', 'photo_url' => '/images/x.png']);

    $this->actingAs($admin)->put(route('admin.team-members.update', $member), teamPayload([
        'name' => 'New Name',
        'role' => 'Coordinator',
        'photo' => UploadedFile::fake()->image('a.png'),
    ]))->assertRedirect(route('admin.team-members.index'));

    $member->refresh();
    $first = $member->photo_path;
    expect($member->name)->toBe('New Name')->and($member->role)->toBe('Coordinator')
        ->and($member->photo_url)->toBeNull();

    $this->actingAs($admin)->put(route('admin.team-members.update', $member), teamPayload([
        'name' => 'New Name',
        'photo' => UploadedFile::fake()->image('b.png'),
    ]));
    $member->refresh();
    expect($member->photo_path)->not->toBe($first);
    Storage::disk(TeamMember::DISK)->assertMissing($first);

    $this->actingAs($admin)->put(route('admin.team-members.update', $member), teamPayload([
        'name' => 'New Name',
        'removePhoto' => true,
    ]));
    expect($member->fresh()->photo_path)->toBeNull();
});

test('admin can hide and delete a member', function () {
    $admin = teamAdmin();
    $member = TeamMember::factory()->create();

    $this->actingAs($admin)->put(route('admin.team-members.update', $member), teamPayload([
        'name' => $member->name,
        'isPublished' => false,
    ]));
    expect($member->fresh()->is_published)->toBeFalse();

    $this->actingAs($admin)->delete(route('admin.team-members.destroy', $member))
        ->assertRedirect(route('admin.team-members.index'));
    expect(TeamMember::count())->toBe(0);
});

test('admin pages render', function () {
    $admin = teamAdmin();
    $member = TeamMember::factory()->create();

    $this->actingAs($admin)->get(route('admin.team-members.index'))
        ->assertOk()->assertInertia(fn (Assert $p) => $p->component('admin/team-members/index')->has('items', 1));
    $this->actingAs($admin)->get(route('admin.team-members.create'))
        ->assertOk()->assertInertia(fn (Assert $p) => $p->component('admin/team-members/create')->has('sections', 2));
    $this->actingAs($admin)->get(route('admin.team-members.edit', $member))
        ->assertOk()->assertInertia(fn (Assert $p) => $p->component('admin/team-members/edit')->where('member.slug', $member->slug));
});

test('validation rejects a missing name, a bad section and a non-image photo', function () {
    $admin = teamAdmin();

    $this->actingAs($admin)->post(route('admin.team-members.store'), teamPayload([
        'name' => '',
        'section' => 'nope',
        'photo' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf'),
    ]))->assertSessionHasErrors(['name', 'section', 'photo']);
});

test('members and guests cannot manage the team', function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);
    $member = TeamMember::factory()->create();

    $this->actingAs($user)->get(route('admin.team-members.index'))->assertForbidden();
    $this->actingAs($user)->post(route('admin.team-members.store'), teamPayload())->assertForbidden();
    $this->actingAs($user)->delete(route('admin.team-members.destroy', $member))->assertForbidden();
    auth()->logout();
    $this->get(route('admin.team-members.index'))->assertRedirect();
    expect(TeamMember::count())->toBe(1);
});

test('admin can view a team member', function () {
    $admin = teamAdmin();
    $member = TeamMember::factory()->withBio()->create();

    $this->actingAs($admin)->get(route('admin.team-members.show', $member))
        ->assertOk()
        ->assertInertia(fn (Assert $p) => $p
            ->component('admin/team-members/show')
            ->where('member.slug', $member->slug)
            ->where('hasProfile', true));
});
