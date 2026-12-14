<?php

use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\ContactMessage;
use App\Models\User;
use App\Notifications\ContactMessageReceivedNotification;
use App\Notifications\ContactMessageReplyNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
    $this->member = User::factory()->create();
    $this->member->assignRole(RoleEnum::USER->value);
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function contactForm(array $overrides = []): array
{
    return [
        'name' => 'Asha Juma',
        'email' => 'asha@example.com',
        'phone' => '',
        'subject' => 'Membership question',
        'message' => 'How do I join?',
        'website' => '',
        ...$overrides,
    ];
}

test('a visitor message is saved and the admins are emailed', function () {
    $this->post(route('public.contact.store'), contactForm())
        ->assertRedirect(route('public.contact'))
        ->assertSessionHasNoErrors();

    $message = ContactMessage::sole();

    expect($message->status())->toBe('unread')
        ->and($message->phone)->toBeNull();
    Notification::assertSentTo($this->admin, ContactMessageReceivedNotification::class);
    Notification::assertNotSentTo($this->member, ContactMessageReceivedNotification::class);
    // The sender gets no automatic email.
    Notification::assertNotSentTo(new AnonymousNotifiable, ContactMessageReplyNotification::class);
});

test('incomplete or header-breaking input is rejected', function () {
    $this->post(route('public.contact.store'), contactForm([
        'name' => '',
        'email' => 'not-an-email',
        'subject' => "Hello\nBcc: someone@example.com",
        'message' => str_repeat('a', 5001),
    ]))->assertSessionHasErrors(['name', 'email', 'subject', 'message']);

    expect(ContactMessage::count())->toBe(0);
});

test('bots and floods are stopped', function () {
    $this->post(route('public.contact.store'), contactForm(['website' => 'https://spam.example']))
        ->assertSessionHasNoErrors();

    expect(ContactMessage::count())->toBe(0);

    foreach (range(1, 5) as $attempt) {
        $this->post(route('public.contact.store'), contactForm())->assertSessionHasNoErrors();
    }

    $this->post(route('public.contact.store'), contactForm())->assertSessionHasErrors('message');

    expect(ContactMessage::count())->toBe(5);

    $this->travel(11)->minutes();
    $this->post(route('public.contact.store'), contactForm())->assertSessionHasNoErrors();
});

test('only admins reach the inbox', function () {
    $message = ContactMessage::factory()->create();

    $this->get(route('admin.contact-messages.show', $message))->assertRedirect(route('login'));
    $this->actingAs($this->member)->get(route('admin.contact-messages.index'))->assertForbidden();
    $this->actingAs($this->member)
        ->post(route('admin.contact-messages.reply', $message), ['reply' => 'Hi'])
        ->assertForbidden();
    $this->actingAs($this->member)->delete(route('admin.contact-messages.destroy', $message))->assertForbidden();

    expect($message->fresh()->read_at)->toBeNull();
    Notification::assertNothingSent();
});

test('opening a message marks it read and one reply is emailed to the sender', function () {
    $message = ContactMessage::factory()->create(['email' => 'asha@example.com', 'subject' => 'Dues']);

    $this->actingAs($this->admin)
        ->get(route('admin.contact-messages.show', $message))
        ->assertInertia(fn (Assert $page) => $page->where('contactMessage.status', 'read'));

    $this->post(route('admin.contact-messages.reply', $message), ['reply' => ''])
        ->assertSessionHasErrors('reply');
    $this->post(route('admin.contact-messages.reply', $message), ['reply' => 'The fee is $20.']);
    $this->post(route('admin.contact-messages.reply', $message), ['reply' => 'Second answer']);

    expect($message->fresh()->reply)->toBe('The fee is $20.')
        ->and($message->fresh()->replied_by)->toBe($this->admin->id)
        ->and($message->fresh()->status())->toBe('replied');

    Notification::assertSentOnDemandTimes(ContactMessageReplyNotification::class, 1);
    Notification::assertSentOnDemand(
        ContactMessageReplyNotification::class,
        function (ContactMessageReplyNotification $notification, array $channels, AnonymousNotifiable $notifiable) {
            $mail = $notification->toMail($notifiable);

            return $notifiable->routes['mail'] === 'asha@example.com'
                && $mail->subject === 'Re: Dues'
                && $mail->replyTo[0][0] === 'ssnindugu@gmail.com';
        },
    );
});

test('both emails are plain text, so typed markup stays text', function () {
    $alert = (new ContactMessageReceivedNotification(1, '[win](https://spam.example)', 'Hello'))->toMail($this->admin);
    $reply = (new ContactMessageReplyNotification('Asha', 'Dues', 'It costs $20 & no more.'))->toMail($this->admin);

    foreach ([$alert, $reply] as $mail) {
        expect($mail->view)->toHaveKey('text')->not->toHaveKey('html')
            ->and($mail->markdown)->toBeNull();
    }

    expect(view($alert->view['text'], $alert->viewData)->render())->toContain('[win](https://spam.example)')
        ->and(view($reply->view['text'], $reply->viewData)->render())->toContain('It costs $20 & no more.');
});

test('the inbox can be searched and filtered', function () {
    ContactMessage::factory()->create(['name' => 'Neema Said']);
    ContactMessage::factory()->replied()->create(['name' => 'Baraka Ali']);

    $this->actingAs($this->admin)
        ->get(route('admin.contact-messages.index', ['status' => 'replied']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 1)
            ->where('items.0.name', 'Baraka Ali')
            ->where('unreadCount', 1));

    $this->get(route('admin.contact-messages.index', ['search' => 'Neema']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.status', 'unread'));
});

test('an admin can delete a message', function () {
    $message = ContactMessage::factory()->create(['name' => 'Spam Sender']);

    $this->actingAs($this->admin)
        ->delete(route('admin.contact-messages.destroy', $message))
        ->assertRedirect(route('admin.contact-messages.index'));

    expect($message->fresh())->toBeNull()
        ->and(AdminActivity::where('action', 'Deleted contact message')->value('target'))->toBe('Spam Sender');
});
