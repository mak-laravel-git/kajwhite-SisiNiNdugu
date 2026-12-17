<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\ClaimRelationshipEnum;
use App\Enums\RoleEnum;
use App\Models\Announcement;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\Testimonial;
use App\Models\User;
use App\Notifications\ComposedEmailNotification;
use App\Notifications\ResetPasswordNotification;
use App\Services\AnnouncementService;
use App\Services\CampaignContributionService;
use App\Services\CampaignPublicationService;
use App\Services\ClaimReviewService;
use App\Services\ClaimSubmissionService;
use App\Services\ComposedEmailService;
use App\Services\ContactMessageService;
use App\Services\ContributionReminderService;
use App\Services\JoiningFeeService;
use App\Services\MemberRegistrationService;
use App\Services\MembershipApprovalService;
use App\Services\MembershipChangeRequestService;
use App\Services\MembershipEligibilityService;
use App\Services\MembershipReapplicationService;
use App\Services\MembershipSuspensionService;
use App\Services\TestimonialService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake('local');

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function notifiedMember(?string $state = 'eligible', array $attributes = []): MemberProfile
{
    $user = User::factory()->create(['name' => 'Bell Member']);
    $user->assignRole(RoleEnum::USER->value);

    $factory = $state === null ? MemberProfile::factory() : MemberProfile::factory()->{$state}();

    return $factory->create(['user_id' => $user->id, ...$attributes]);
}

function notifiedObligation(MemberProfile $profile, int $dueInDays = 5): CampaignObligation
{
    $campaign = Campaign::factory()->published()->create([
        'title' => 'Memorial for Bell',
        'due_at' => now()->addDays($dueInDays)->endOfDay()->startOfSecond(),
    ]);

    return CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => $campaign->amount_per_member_cents,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);
}

function notifiedProof(): UploadedFile
{
    return UploadedFile::fake()->create('proof.pdf', 20, 'application/pdf');
}

/**
 * @return list<string> what the user's bell holds
 */
function bellTitles(User $user): array
{
    return $user->notifications()->get()->pluck('data.title')->sort()->values()->all();
}

/**
 * @return array<string, mixed>
 */
function notifiedApplication(array $overrides = []): array
{
    return [
        'name' => 'New Applicant',
        'email' => 'applicant@example.com',
        'password' => 'secret-password-123',
        'phone' => '+1 202-555-4100',
        'country' => 'USA',
        'state' => 'Virginia',
        'city' => 'Arlington',
        'next_of_kin' => ['name' => 'Omar Hassan', 'relationship' => 'Spouse', 'phone' => '+1 202-555-4101'],
        ...$overrides,
    ];
}

test('registration tells the applicant and the admins', function () {
    $user = app(MemberRegistrationService::class)->register(notifiedApplication());

    expect(bellTitles($user))->toBe(['We received your membership application'])
        ->and(bellTitles($this->admin))->toBe(['New membership application'])
        ->and($this->admin->notifications()->first()->data['url'])
        ->toBe(route('admin.applications.show', $user->memberProfile, false));
});

test('an admin-created account is welcomed without the password or link, and admins are not alerted', function () {
    $user = app(MemberRegistrationService::class)->createByAdmin(notifiedApplication(), $this->admin);

    $data = $user->notifications()->sole()->data;

    expect($data['title'])->toBe('Welcome to Sisi Ni Ndugu')
        ->and(json_encode($data))->not->toContain('password')
        ->not->toContain('token')
        ->and($this->admin->notifications()->count())->toBe(0);
});

test('application decisions reach the applicant', function () {
    $approval = app(MembershipApprovalService::class);

    $asked = notifiedMember(null);
    $approval->requestInfo($asked, $this->admin, 'Send your address.');

    $approved = notifiedMember(null);
    verifiedJoiningFee($approved);
    $approval->approve($approved, $this->admin);
    $approval->approve($approved->fresh(), $this->admin);

    $rejected = notifiedMember(null);
    $approval->reject($rejected, $this->admin, 'Private reason');

    expect($asked->user->notifications()->sole()->data['message'])->toContain('Send your address.')
        ->and(bellTitles($approved->user))->toBe(['Your membership is approved'])
        ->and(bellTitles($rejected->user))->toBe(['Update on your membership application'])
        ->and(json_encode($rejected->user->notifications()->sole()->data))->not->toContain('Private reason');
});

test('eligibility, removal and termination reach the member', function () {
    $service = app(MembershipEligibilityService::class);

    $ready = notifiedMember('probationary', ['probation_end_date' => now()->subDay()]);
    $service->markEligible($ready, $this->admin, true);
    $service->markEligible($ready->fresh(), $this->admin, true);

    $removed = notifiedMember();
    $service->remove($removed, $this->admin, 'Reason');

    $terminated = notifiedMember();
    $service->terminate($terminated, $this->admin, 'Reason');

    expect(bellTitles($ready->user))->toBe(['You are now an eligible member'])
        ->and(bellTitles($removed->user))->toBe(['Your membership has been removed'])
        ->and(bellTitles($terminated->user))->toBe(['Your membership has been terminated']);
});

test('suspension, late payment and reinstatement reach the member', function () {
    $profile = notifiedMember();
    $obligation = notifiedObligation($profile, -30);

    app(MembershipSuspensionService::class)->suspendForOverdueContributions();
    app(MembershipSuspensionService::class)->suspendForOverdueContributions();

    expect(bellTitles($profile->user))->toBe(['Your membership is suspended']);

    $service = app(CampaignContributionService::class);
    $service->submit($profile->fresh(), $obligation->fresh(), 'Z-1', now()->toDateString(), notifiedProof());
    $service->verify($obligation->fresh(), $this->admin);

    expect(bellTitles($profile->user))->toContain(
        'Your contribution is verified',
        'Your probation period has restarted',
        'Your membership is active again',
    );
});

test('joining fee payments alert the admins and the decision reaches the member', function () {
    $profile = notifiedMember(null);
    $fee = unpaidJoiningFee($profile);
    $service = app(JoiningFeeService::class);

    $service->submit($profile->fresh(), 'Z-1', now()->toDateString(), notifiedProof());
    expect(bellTitles($this->admin))->toBe(['Membership fee payment to verify']);

    expect($service->reject($fee->fresh(), $this->admin, 'Blurry proof'))->toBeTrue()
        ->and($service->reject($fee->fresh(), $this->admin, 'Again'))->toBeFalse()
        ->and(bellTitles($profile->user))->toBe(['Your membership fee payment was not accepted']);

    $service->submit($profile->fresh(), 'Z-2', now()->toDateString(), notifiedProof());
    $service->verify($fee->fresh(), $this->admin);
    $service->verify($fee->fresh(), $this->admin);

    expect(bellTitles($profile->user))->toBe(['Your membership fee is verified', 'Your membership fee payment was not accepted']);
});

test('contribution payments alert the admins and the decision reaches the member', function () {
    $profile = notifiedMember();
    $obligation = notifiedObligation($profile);
    $service = app(CampaignContributionService::class);

    $service->submit($profile, $obligation, 'Z-1', now()->toDateString(), notifiedProof());
    $service->reject($obligation->fresh(), $this->admin, 'Wrong amount');
    $service->reject($obligation->fresh(), $this->admin, 'Wrong amount');

    expect(bellTitles($this->admin))->toBe(['Contribution payment to verify'])
        ->and(bellTitles($profile->user))->toBe(['Your contribution payment was not accepted']);
});

test('claims are followed from submission to decision', function () {
    $profile = notifiedMember();
    $submissions = app(ClaimSubmissionService::class);
    $reviews = app(ClaimReviewService::class);
    $data = [
        'deceasedName' => 'Late Relative',
        'relationship' => ClaimRelationshipEnum::cases()[0]->value,
        'dateOfDeath' => now()->subDays(2)->toDateString(),
        'description' => 'Details',
        'nextOfKinName' => 'Kin',
        'nextOfKinContact' => '+1 202-555-4101',
    ];

    $claim = $submissions->submitForMember($profile, $profile->user, $data, []);
    $reviews->requestInfo($claim, $this->admin, 'Send the certificate.');
    $submissions->addInformation($claim->fresh(), $profile->user, 'Here it is.', []);
    $reviews->approve($claim->fresh(), $this->admin);
    $reviews->approve($claim->fresh(), $this->admin);

    expect(bellTitles($profile->user))->toBe([
        'Bereavement claim received',
        'More information needed for your claim',
        'Your bereavement claim is approved',
    ])->and(bellTitles($this->admin))->toBe(['Claim information received', 'New bereavement claim'])
        ->and(json_encode($profile->user->notifications()->get()->pluck('data')))->not->toContain('Late Relative');

    $other = $submissions->submitForAdmin($profile, $this->admin, [...$data, 'deceasedName' => 'Second Relative'], []);
    $reviews->reject($other, $this->admin, 'Not covered');

    expect(bellTitles($profile->user))->toContain('Update on your bereavement claim')
        ->and($this->admin->notifications()->count())->toBe(2);
});

test('change requests are followed both ways', function () {
    $profile = notifiedMember();
    $service = app(MembershipChangeRequestService::class);
    $proposed = ['next_of_kin' => ['name' => 'New Kin', 'relationship' => 'Spouse', 'contactNumber' => '+1 202-555-4102']];

    $service->apply($service->submit($profile, $profile->user, 'Please update', $proposed), $this->admin);
    $service->decline($service->submit($profile->fresh(), $profile->user, 'Again', $proposed), $this->admin, 'No');

    expect(bellTitles($profile->user))->toBe(['Your change request was applied', 'Your change request was declined'])
        ->and(bellTitles($this->admin))->toBe(['New change request', 'New change request']);
});

test('testimonials alert the admins and the review reaches the member', function () {
    $profile = notifiedMember();
    $service = app(TestimonialService::class);

    $testimonial = $service->submit($profile, 'A very kind community.');
    $service->approve($testimonial, $this->admin);

    expect(bellTitles($this->admin))->toBe(['Testimonial to review'])
        ->and(bellTitles($profile->user))->toBe(['Your testimonial is published']);
});

test('campaigns, announcements, reminders, composed emails and contact messages are saved', function () {
    $profile = notifiedMember('eligible', ['approved_at' => now()->subDays(30)]);

    app(CampaignPublicationService::class)->publish(
        Campaign::factory()->create(['title' => 'Memorial A', 'date_of_loss' => now()->subDay(), 'announcement_at' => now()]),
        $this->admin,
    );
    app(AnnouncementService::class)->publish(Announcement::factory()->create(['deceased_name' => 'Mzee Juma']), $this->admin);
    notifiedObligation($profile, 2);
    app(ContributionReminderService::class)->sendAutomatic();
    app(ComposedEmailService::class)->send('all_members', 'Meeting', 'We meet on Sunday.', $this->admin);
    app(ContactMessageService::class)->submit(['name' => 'Visitor', 'email' => 'v@example.com', 'subject' => 'Hello', 'message' => 'Hi']);

    expect(bellTitles($profile->user))->toContain(
        'New bereavement campaign: Memorial A',
        'Death announcement: Mzee Juma',
        'Contribution reminder',
        'Meeting',
    )->and(bellTitles($this->admin))->toBe(['New contact message']);
});

test('a returning member reapplying alerts the admins', function () {
    $profile = notifiedMember('removed', [
        'removed_at' => now()->subDays(100),
        'reapplication_eligible_at' => now()->subDays(10),
    ]);

    app(MembershipReapplicationService::class)->reapply($profile, [
        ...notifiedApplication(['name' => 'Bell Member']),
        'accept_privacy' => true,
        'accept_terms' => true,
    ]);

    expect(bellTitles($profile->user))->toBe(['We received your reapplication'])
        ->and(bellTitles($this->admin))->toBe(['New reapplication']);
});

test('the password reset email is queued and leaves nothing in the bell', function () {
    Notification::fake();
    $user = notifiedMember()->user;

    Password::sendResetLink(['email' => $user->email]);

    Notification::assertSentTo($user, ResetPasswordNotification::class,
        fn (ResetPasswordNotification $mail, array $channels) => $channels === ['mail']);
});

test('portal notifications are pushed live with only their title', function () {
    Notification::fake();
    $user = notifiedMember()->user;

    app(ComposedEmailService::class)->send('all_members', 'Meeting', str_repeat('Long body. ', 2000), $this->admin);

    Notification::assertSentTo($user, ComposedEmailNotification::class,
        function (ComposedEmailNotification $notification, array $channels) use ($user): bool {
            $push = $notification->toBroadcast($user);

            return $channels === ['database', 'broadcast', 'mail']
                && $push->data === ['category' => 'general', 'title' => 'Meeting']
                && $push->connection === 'sync';
        });
});

test('a user may listen only on their own channel', function () {
    config()->set('broadcasting.default', 'reverb');
    config()->set('broadcasting.connections.reverb', [
        'driver' => 'reverb',
        'key' => 'test-key',
        'secret' => 'test-secret',
        'app_id' => 'test-app',
        'options' => ['host' => 'ws.example.test', 'port' => 443, 'scheme' => 'https', 'useTLS' => true],
    ]);
    // Channels are registered on the default connection at boot, which is `null` in tests.
    require base_path('routes/channels.php');

    $user = notifiedMember()->user;
    $listen = fn (int $id) => $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => '123.456',
        'channel_name' => "private-App.Models.User.{$id}",
    ]);

    $listen($user->id)->assertOk();
    $listen($this->admin->id)->assertForbidden();
});

test('users see, filter and page through only their own notifications', function () {
    $profile = notifiedMember();
    $user = $profile->user;

    foreach (range(1, 17) as $number) {
        app(ComposedEmailService::class)->send('all_members', "Message {$number}", 'Body', $this->admin);
    }

    app(TestimonialService::class)->approve(Testimonial::factory()->create(['member_profile_id' => $profile->id]), $this->admin);

    $this->actingAs($user)->get(route('member.notifications'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/notifications')
            ->has('notifications', 15)
            ->where('pagination.total', 18)
            ->where('unreadNotificationsCount', 18));

    $this->get(route('member.notifications', ['page' => 2]))
        ->assertInertia(fn (Assert $page) => $page->has('notifications', 3));

    $this->get(route('member.notifications', ['category' => 'payments']))
        ->assertInertia(fn (Assert $page) => $page->has('notifications', 0));

    $this->get(route('member.dashboard'))
        ->assertInertia(fn (Assert $page) => $page->has('recentNotifications', 5));

    $this->actingAs($this->admin)->get(route('admin.notifications'))
        ->assertInertia(fn (Assert $page) => $page->component('admin/notifications')->has('notifications', 0));
});

test('notifications can be marked read, opened and marked all read, but never by someone else', function () {
    $user = app(MemberRegistrationService::class)->register(notifiedApplication());
    app(ComposedEmailService::class)->send('admins', 'For admins', 'Body', $this->admin);

    $mine = $user->notifications()->sole();
    $theirs = $this->admin->notifications()->first();

    $this->actingAs($user)->post(route('member.notifications.read', $theirs->id))->assertNotFound();
    expect($theirs->fresh()->read_at)->toBeNull();

    // An applicant waiting for approval can use the bell too.
    $this->from(route('member.notifications'))
        ->post(route('member.notifications.read', $mine->id))
        ->assertRedirect(route('member.notifications'));
    expect($mine->fresh()->read_at)->not->toBeNull();

    $this->post(route('member.notifications.read', $mine->id), ['open' => true])
        ->assertRedirect(route('member.membership'));

    $this->get(route('member.notifications', ['status' => 'unread']))
        ->assertInertia(fn (Assert $page) => $page->has('notifications', 0));

    $this->actingAs($this->admin)->post(route('admin.notifications.read-all'))->assertRedirect();
    expect($this->admin->unreadNotifications()->count())->toBe(0);
});

test('the member dashboard shows the configured probation length', function () {
    config(['snn.probation_days' => 60]);
    $profile = notifiedMember('probationary');

    $this->actingAs($profile->user)
        ->get(route('member.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/dashboard')
            ->where('snnPolicy.probationDays', 60)
            ->where('application.id', fn ($id) => $id !== null));
});
