<?php

use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Enums\TestimonialStatusEnum;
use App\Models\MemberProfile;
use App\Models\Testimonial;
use App\Models\User;
use App\Notifications\TestimonialReviewedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function testimonialAuthor(string $name = 'Brendan Wells', string $state = 'probationary'): MemberProfile
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->{$state}()->create(['user_id' => $user->id]);
}

const TESTIMONIAL_TEXT = 'SNN stood with my family when we needed it most.';

test('only an approved member can submit, one pending at a time', function () {
    $this->post(route('member.testimonials.store'), ['content' => TESTIMONIAL_TEXT])->assertRedirect(route('login'));

    foreach (['suspended', 'removed'] as $state) {
        $this->actingAs(testimonialAuthor('No Entry', $state)->user)
            ->post(route('member.testimonials.store'), ['content' => TESTIMONIAL_TEXT])
            ->assertSessionHasErrors('content');
    }

    $pending = testimonialAuthor('Pending Person');
    $pending->update(['membership_status' => MembershipStatusEnum::PENDING_APPROVAL]);
    $this->actingAs($pending->user)
        ->post(route('member.testimonials.store'), ['content' => TESTIMONIAL_TEXT])
        ->assertRedirect(route('member.dashboard'));

    expect(Testimonial::count())->toBe(0);

    $author = testimonialAuthor();

    $this->actingAs($author->user)
        ->post(route('member.testimonials.store'), ['content' => 'Too short'])
        ->assertSessionHasErrors('content');

    $this->actingAs($author->user)
        ->post(route('member.testimonials.store'), ['content' => TESTIMONIAL_TEXT])
        ->assertRedirect(route('member.testimonials.index'));

    $this->actingAs($author->user)
        ->post(route('member.testimonials.store'), ['content' => TESTIMONIAL_TEXT])
        ->assertSessionHasErrors('content');

    $this->actingAs($author->user)
        ->get(route('member.testimonials.create'))
        ->assertRedirect(route('member.testimonials.index'));

    expect(Testimonial::count())->toBe(1);
});

test('a member can change or delete only their own pending testimonial', function () {
    $author = testimonialAuthor();
    $testimonial = Testimonial::factory()->create(['member_profile_id' => $author->id]);
    $other = testimonialAuthor('Other Person');

    $this->actingAs($other->user)->get(route('member.testimonials.edit', $testimonial))->assertForbidden();
    $this->actingAs($other->user)
        ->put(route('member.testimonials.update', $testimonial), ['content' => TESTIMONIAL_TEXT])
        ->assertForbidden();
    $this->actingAs($other->user)->delete(route('member.testimonials.destroy', $testimonial))->assertForbidden();
    $this->actingAs($other->user)
        ->get(route('member.testimonials.index'))
        ->assertInertia(fn (Assert $page) => $page->has('testimonials', 0));

    $this->actingAs($author->user)->get(route('member.testimonials.edit', $testimonial))->assertOk();
    $this->actingAs($author->user)->put(route('member.testimonials.update', $testimonial), ['content' => TESTIMONIAL_TEXT]);

    expect($testimonial->fresh()->content)->toBe(TESTIMONIAL_TEXT);

    $testimonial->update(['status' => TestimonialStatusEnum::APPROVED]);

    $this->actingAs($author->user)->delete(route('member.testimonials.destroy', $testimonial))->assertForbidden();

    $testimonial->update(['status' => TestimonialStatusEnum::PENDING]);
    $this->actingAs($author->user)->delete(route('member.testimonials.destroy', $testimonial));

    expect($testimonial->fresh())->toBeNull();
});

test('an admin approves, hides, republishes and removes; the member is emailed once', function () {
    $author = testimonialAuthor();
    $testimonial = Testimonial::factory()->create(['member_profile_id' => $author->id]);

    $this->actingAs($author->user)->post(route('admin.testimonials.approve', $testimonial))->assertForbidden();

    $this->actingAs($this->admin)->post(route('admin.testimonials.approve', $testimonial));
    $publishedAt = $testimonial->fresh()->published_at;

    expect($testimonial->fresh()->status)->toBe(TestimonialStatusEnum::APPROVED)
        ->and($publishedAt)->not->toBeNull();

    // An approved testimonial is taken down by hiding it, not rejecting it.
    $this->actingAs($this->admin)->post(route('admin.testimonials.reject', $testimonial));

    expect($testimonial->fresh()->status)->toBe(TestimonialStatusEnum::APPROVED);

    $this->actingAs($this->admin)->post(route('admin.testimonials.hide', $testimonial));

    expect($testimonial->fresh()->status)->toBe(TestimonialStatusEnum::HIDDEN);

    $this->travel(1)->days();
    $this->actingAs($this->admin)->post(route('admin.testimonials.approve', $testimonial));

    expect($testimonial->fresh()->published_at->equalTo($publishedAt))->toBeTrue();

    Notification::assertSentToTimes($author->user, TestimonialReviewedNotification::class, 1);

    $this->actingAs($this->admin)
        ->delete(route('admin.testimonials.destroy', $testimonial))
        ->assertRedirect(route('admin.testimonials.index'));

    expect($testimonial->fresh())->toBeNull();
});

test('a rejection note is shown to the member', function () {
    $author = testimonialAuthor();
    $testimonial = Testimonial::factory()->create(['member_profile_id' => $author->id]);

    $this->actingAs($this->admin)
        ->post(route('admin.testimonials.reject', $testimonial), ['feedback' => 'Please leave out names.']);

    $this->actingAs($author->user)
        ->get(route('member.testimonials.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('testimonials.0.status', 'rejected')
            ->where('testimonials.0.feedback', 'Please leave out names.')
            ->where('blockedReason', null));

    Notification::assertSentTo($author->user, TestimonialReviewedNotification::class,
        fn (TestimonialReviewedNotification $mail) => ! $mail->approved);
});

test('the public site shows approved testimonials with a short name only', function () {
    Testimonial::factory()->approved()->create(['member_profile_id' => testimonialAuthor()->id]);
    Testimonial::factory()->create(['member_profile_id' => testimonialAuthor('Still Pending')->id]);
    Testimonial::factory()->approved()->create(['member_profile_id' => testimonialAuthor('Gone Member', 'removed')->id]);

    foreach (['public.testimonials', 'home'] as $route) {
        $this->get(route($route))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('testimonials', 1)
                ->where('testimonials.0.authorName', 'Brendan W.')
                ->has('testimonials.0', fn (Assert $item) => $item
                    ->hasAll(['id', 'content', 'authorName', 'publishedAt'])));
    }
});

test('the admin list filters by status and name', function () {
    Testimonial::factory()->create(['member_profile_id' => testimonialAuthor()->id]);
    Testimonial::factory()->approved()->create(['member_profile_id' => testimonialAuthor('Amina Hassan')->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.testimonials.index', ['status' => 'approved']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.authorName', 'Amina Hassan'));

    $this->actingAs($this->admin)
        ->get(route('admin.testimonials.index', ['search' => 'Brendan']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.publicName', 'Brendan W.'));
});
