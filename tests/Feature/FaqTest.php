<?php

use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\Faq;
use App\Models\User;
use Database\Seeders\FaqSeeder;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

function faqAdmin(): User
{
    test()->seed([PermissionSeeder::class, RoleSeeder::class]);
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    return $admin;
}

function faqPayload(array $overrides = []): array
{
    return [
        'category' => 'Membership',
        'question' => 'Can I join twice?',
        'answer' => 'No.',
        'sortOrder' => 3,
        'isPublished' => true,
        ...$overrides,
    ];
}

test('the seeder adds the ten existing questions, is repeatable and keeps admin edits', function () {
    $this->seed(FaqSeeder::class);
    Faq::where('question', 'What is the probationary period?')->update(['answer' => 'Edited by admin']);
    $this->seed(FaqSeeder::class);

    expect(Faq::count())->toBe(10)
        ->and(Faq::where('question', 'What is the probationary period?')->first()->answer)->toBe('Edited by admin')
        ->and(Faq::ordered()->first()->question)->toBe('How much does it cost to join Sisi Ni Ndugu?');
});

test('the public FAQ page lists only published questions in order', function () {
    Faq::factory()->create(['question' => 'Second?', 'sort_order' => 2]);
    Faq::factory()->create(['question' => 'First?', 'sort_order' => 1]);
    Faq::factory()->unpublished()->create(['question' => 'Hidden?']);

    $this->get(route('public.faq'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/faq')
            ->has('faqs', 2)
            ->where('faqs.0.question', 'First?')
            ->where('faqs.1.question', 'Second?'));
});

test('admin pages render', function () {
    $admin = faqAdmin();
    $faq = Faq::factory()->create();

    $this->actingAs($admin)->get(route('admin.faqs.index'))
        ->assertOk()->assertInertia(fn (Assert $p) => $p->component('admin/faqs/index')->has('items', 1));
    $this->actingAs($admin)->get(route('admin.faqs.create'))
        ->assertOk()->assertInertia(fn (Assert $p) => $p->component('admin/faqs/create')->has('categories', 1));
    $this->actingAs($admin)->get(route('admin.faqs.edit', $faq))
        ->assertOk()->assertInertia(fn (Assert $p) => $p->component('admin/faqs/edit')->where('faq.id', $faq->id));
});

test('admin can add, edit, hide and remove a FAQ', function () {
    $admin = faqAdmin();

    $this->actingAs($admin)->post(route('admin.faqs.store'), faqPayload())
        ->assertRedirect(route('admin.faqs.index'));
    $faq = Faq::firstWhere('question', 'Can I join twice?');
    expect($faq->sort_order)->toBe(3)->and($faq->is_published)->toBeTrue();

    $this->actingAs($admin)->put(route('admin.faqs.update', $faq), faqPayload([
        'question' => 'Can I join twice? (edited)',
        'isPublished' => false,
    ]))->assertRedirect(route('admin.faqs.index'));
    expect($faq->fresh()->question)->toBe('Can I join twice? (edited)')
        ->and($faq->fresh()->is_published)->toBeFalse();

    $this->actingAs($admin)->delete(route('admin.faqs.destroy', $faq))
        ->assertRedirect(route('admin.faqs.index'));
    expect(Faq::count())->toBe(0)
        ->and(AdminActivity::whereIn('action', ['Added FAQ', 'Updated FAQ', 'Removed FAQ'])->count())->toBe(3);
});

test('validation rejects missing and oversized fields', function () {
    $admin = faqAdmin();

    $this->actingAs($admin)->post(route('admin.faqs.store'), faqPayload([
        'category' => '',
        'question' => '',
        'answer' => str_repeat('a', 5001),
    ]))->assertSessionHasErrors(['category', 'question', 'answer']);
});

test('members and guests cannot manage FAQs', function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);
    $faq = Faq::factory()->create();

    $this->actingAs($user)->get(route('admin.faqs.index'))->assertForbidden();
    $this->actingAs($user)->post(route('admin.faqs.store'), faqPayload())->assertForbidden();
    $this->actingAs($user)->delete(route('admin.faqs.destroy', $faq))->assertForbidden();
    auth()->logout();
    $this->get(route('admin.faqs.index'))->assertRedirect();
    expect(Faq::count())->toBe(1);
});
