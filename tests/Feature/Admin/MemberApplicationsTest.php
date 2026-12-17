<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\JoiningFeeService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(JoiningFeeSubmission::DISK);
});

function adminUser(RoleEnum $role = RoleEnum::ADMIN): User
{
    $user = User::factory()->create();
    $user->assignRole($role->value);

    return $user;
}

function pendingApplication(array $attributes = [], string $name = 'Pending Person'): MemberProfile
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->create(['user_id' => $user->id, ...$attributes]);
}

test('a newly registered applicant shows up in the admin applications list and detail', function () {
    $this->post(route('register.store'), [
        'name' => 'Mariam Juma', 'email' => 'mariam@example.com',
        'password' => 'Secret-pass-123', 'password_confirmation' => 'Secret-pass-123',
        'phone' => '+1 202-555-3000', 'country' => 'USA', 'state' => 'Maryland', 'city' => 'Silver Spring',
        'next_of_kin' => ['name' => 'Hassan Juma', 'relationship' => 'Spouse', 'phone' => '+1 202-555-3001'],
        'spouse' => 'Hassan Juma', 'children' => ['Lisa Juma'],
        'accept_privacy' => true, 'accept_terms' => true,
    ]);
    auth()->logout();

    $this->actingAs(adminUser());
    $profile = MemberProfile::firstOrFail();

    $this->get(route('admin.applications.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/applications/index')
            ->has('items', 1)
            ->where('items.0.fullName', 'Mariam Juma')
            ->where('items.0.status', 'pending_approval')
            ->where('pagination.total', 1));

    $this->get(route('admin.applications.show', $profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/applications/show')
            ->where('member.nextOfKin.name', 'Hassan Juma')
            ->has('member.family', 2));
});

test('approving assigns sequential membership numbers and starts probation', function () {
    $this->actingAs($admin = adminUser());
    $first = pendingApplication(name: 'First');
    $second = pendingApplication(name: 'Second');
    verifiedJoiningFee($first);
    verifiedJoiningFee($second);

    $this->post(route('admin.applications.approve', $first), ['notes' => 'Welcome'])
        ->assertRedirect(route('admin.applications.index'));
    $this->post(route('admin.applications.approve', $second))->assertRedirect();

    $first->refresh();
    $second->refresh();

    expect($first->membership_number)->toBe(1)
        ->and($second->membership_number)->toBe(2)
        ->and($first->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($first->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($first->approved_at)->not->toBeNull()
        ->and($first->probation_end_date->isSameDay($first->probation_start_date->copy()->addDays(90)))->toBeTrue()
        ->and($first->reviewed_by)->toBe($admin->id)
        ->and($first->admin_notes)->toBe('Welcome');

    expect(AdminActivity::where('action', 'Approved membership application')->count())->toBe(2);
});

test('an application is never approved twice and numbers are not reused', function () {
    $this->actingAs(adminUser());
    $profile = pendingApplication();
    verifiedJoiningFee($profile);

    $this->post(route('admin.applications.approve', $profile));
    $this->post(route('admin.applications.approve', $profile));

    expect($profile->refresh()->membership_number)->toBe(1)
        ->and(AdminActivity::count())->toBe(1);

    $next = pendingApplication(name: 'Next');
    verifiedJoiningFee($next);
    $this->post(route('admin.applications.approve', $next));

    expect($next->refresh()->membership_number)->toBe(2);
});

test('approval fails until the joining fee is verified', function () {
    $this->actingAs(adminUser());
    $profile = pendingApplication();
    unpaidJoiningFee($profile);

    $this->post(route('admin.applications.approve', $profile))
        ->assertSessionHasErrors('joiningFee');

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->membership_number)->toBeNull();
});

test('approval starts probation on the approval date, not the fee payment date', function () {
    $this->actingAs(adminUser());
    $profile = pendingApplication();
    $paidAt = now()->subDays(17)->toDateString();
    verifiedJoiningFee($profile, $paidAt);

    $this->post(route('admin.applications.approve', $profile))
        ->assertRedirect(route('admin.applications.index'));

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($profile->probation_start_date->toDateString())->toBe(now()->toDateString())
        ->and($profile->probation_end_date->toDateString())->toBe(
            now()->addDays(MemberProfile::probationDays())->toDateString()
        );
});

test('rejecting stores the reason and never assigns a number', function () {
    $this->actingAs(adminUser(RoleEnum::SUPER_ADMIN));
    $profile = pendingApplication();

    $this->post(route('admin.applications.reject', $profile), ['notes' => 'Outside DMV'])->assertRedirect();

    $profile->refresh();
    expect($profile->membership_status)->toBe(MembershipStatusEnum::REJECTED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->rejection_reason)->toBe('Outside DMV')
        ->and($profile->membership_number)->toBeNull();

    $this->post(route('admin.applications.approve', $profile))->assertRedirect();
    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::REJECTED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE);
});

test('requesting information records the note and needs text', function () {
    $this->actingAs(adminUser());
    $profile = pendingApplication();

    $this->post(route('admin.applications.request-info', $profile), ['notes' => ''])->assertSessionHasErrors('notes');
    $this->post(route('admin.applications.request-info', $profile), ['notes' => 'Proof of address'])->assertRedirect();

    expect($profile->refresh()->admin_notes)->toBe('Info requested: Proof of address')
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE);
});

test('members and guests cannot reach or act on applications', function () {
    $profile = pendingApplication();
    $member = User::factory()->create();
    $member->assignRole(RoleEnum::USER->value);

    $this->post(route('admin.applications.approve', $profile))->assertRedirect(route('login'));

    $this->actingAs($member);
    $this->get(route('admin.applications.index'))->assertForbidden();
    $this->get(route('admin.applications.show', $profile))->assertForbidden();
    $this->post(route('admin.applications.approve', $profile))->assertForbidden();
    $this->post(route('admin.applications.reject', $profile))->assertForbidden();
    $this->get(route('admin.members.index'))->assertForbidden();

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE);
});

test('the applications list filters by status and search', function () {
    $this->actingAs(adminUser());
    pendingApplication(name: 'Amina Pending');
    pendingApplication([
        'membership_status' => MembershipStatusEnum::REJECTED,
        'eligibility_status' => EligibilityStatusEnum::NONE,
    ], name: 'Rashid Rejected');

    $this->get(route('admin.applications.index'))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.fullName', 'Amina Pending'));
    $this->get(route('admin.applications.index', ['status' => 'all']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 2));
    $this->get(route('admin.applications.index', ['status' => 'all', 'search' => 'Rashid']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.fullName', 'Rashid Rejected'));
});

test('the members list excludes unreviewed applications and supports filters', function () {
    $this->actingAs(adminUser());
    pendingApplication(name: 'Still Pending');
    MemberProfile::factory()->probationary()->create(['phone' => '+1 301-555-0000', 'membership_number' => 2, 'state' => 'Virginia', 'user_id' => User::factory()->create(['name' => 'Beta Member'])->id]);
    MemberProfile::factory()->eligible()->create(['phone' => '+1 301-555-0000', 'membership_number' => 1, 'state' => 'Maryland', 'user_id' => User::factory()->create(['name' => 'Alpha Member'])->id]);

    $this->get(route('admin.members.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/members/index')
            ->has('items', 2)
            ->where('items.0.fullName', 'Alpha Member')
            ->where('items.1.fullName', 'Beta Member')
            ->where('states', fn ($states) => collect($states)->contains('Maryland') && collect($states)->contains('Virginia')));

    $this->get(route('admin.members.index', ['status' => 'probationary']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.fullName', 'Beta Member'));
    $this->get(route('admin.members.index', ['state' => 'Maryland']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.fullName', 'Alpha Member'));
    $this->get(route('admin.members.index', ['search' => '2']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.membershipNumber', 2));
});

test('the admin dashboard reports real member statistics', function () {
    $this->actingAs($admin = adminUser());
    pendingApplication(name: 'Recent Applicant');
    MemberProfile::factory()->eligible()->count(2)->sequence(['membership_number' => 1], ['membership_number' => 2])->create();
    MemberProfile::factory()->probationary()->create(['membership_number' => 3]);
    MemberProfile::factory()->overdue()->create(['membership_number' => 4]);
    AdminActivity::factory()->create(['admin_id' => $admin->id, 'action' => 'Approved membership application', 'target' => 'Someone (#1)']);

    $submittedProfile = pendingApplication(name: 'Fee Submitted');
    unpaidJoiningFee($submittedProfile);
    app(JoiningFeeService::class)->submit(
        $submittedProfile,
        'ZELLE-DASH-1',
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 50, 'application/pdf'),
    );

    $verifiedProfile = pendingApplication(name: 'Fee Verified');
    verifiedJoiningFee($verifiedProfile);

    $this->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('memberStats.totalMembers', 4)
            ->where('memberStats.suspended', 1)
            ->where('memberStats.pending', 3)
            ->where('memberStats.eligible', 2)
            ->where('memberStats.probationary', 1)
            ->where('memberStats.overdue', 1)
            ->has('membershipGrowth', 6)
            ->where('membershipGrowth.5.members', 4)
            ->where('auth.user.name', $admin->name)
            ->where('joiningFeeStats.pendingSubmittedCount', 1)
            ->where('joiningFeeStats.verifiedTotalCents', 1000)
            ->has('pendingJoiningFees', 1)
            ->where('pendingJoiningFees.0.memberName', 'Fee Submitted')
            ->where('pendingJoiningFees.0.memberProfileId', (string) $submittedProfile->id)
            ->has('recentApplications', 3)
            ->where('recentApplications.0.membershipStatus', 'pending_approval')
            ->where('recentApplications.0.eligibilityStatus', 'none')
            ->has('recentActivities', 1)
            ->where('recentActivities.0.adminName', $admin->name));
});

test('an applicant sees only their own application on the member dashboard', function () {
    $mine = pendingApplication(name: 'My Self');
    pendingApplication(name: 'Someone Else');

    $this->actingAs($mine->user)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/dashboard')
            ->where('application.fullName', 'My Self')
            ->where('application.status', 'pending_approval')
            ->where('application.membershipNumber', null));
});
