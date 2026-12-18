<?php

use App\Enums\PortalEnum;
use App\Enums\RoleEnum;
use App\Models\Announcement;
use App\Models\Campaign;
use App\Models\ContactMessage;
use App\Models\Faq;
use App\Models\MemberImportBatch;
use App\Models\MemberProfile;
use App\Models\TeamMember;
use App\Models\Testimonial;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\TeamMemberSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

function userWithRoles(RoleEnum ...$roles): User
{
    $user = User::factory()->create();
    $user->assignRole(array_map(fn (RoleEnum $role) => $role->value, $roles));

    return $user;
}

/**
 * URL for a portal route name, filling every parameter: profile-bound
 * parameters get a real member profile, the rest a sample id.
 */
function portalUrl(string $name): string
{
    $parameters = [];

    foreach (Route::getRoutes()->getByName($name)->parameterNames() as $parameter) {
        $parameters[$parameter] = match ($parameter) {
            'application', 'member' => MemberProfile::factory()->create()->id,
            'announcement' => Announcement::factory()->published()->create()->id,
            'contactMessage' => ContactMessage::factory()->create()->id,
            'testimonial' => Testimonial::factory()->create()->id,
            'faq' => Faq::factory()->create()->id,
            'teamMember' => TeamMember::factory()->create()->slug,
            'report' => 'members',
            'campaign' => Campaign::factory()->published()->create()->id,
            'batch' => MemberImportBatch::factory()->create()->id,
            default => 'm-001',
        };
    }

    return route($name, $parameters);
}

/**
 * Route names declared in a portal route file (kept in sync automatically so
 * every new page is covered by the access tests).
 *
 * @return array<string, array{string}>
 */
function portalRouteNames(string $portal): array
{
    preg_match_all("/->name\\('([^']+)'\\)/", file_get_contents(dirname(__DIR__, 3)."/routes/{$portal}.php"), $matches);

    return collect($matches[1])
        ->reject(fn (string $name) => str_ends_with($name, '.') || preg_match('/\.(approve|reject|request-info|store|update|destroy|information|mark-eligible|remove|submit|remind|verify-fee|reject-fee|joining-fee-proof|email-change\.(verify|resend|cancel)|apply|decline|terminate|restore|record-payment|hide|unpublish|archive|test-send|read|read-all|confirm|activation|verify|deactivate|reactivate)$/', $name) || in_array($name, ['claims.show', 'claims.documents.show', 'claims.payment-details.qr', 'contributions.zelle-qr', 'payments.snn-qr', 'claims.payments.show', 'claims.payments.proof', 'settings.payment.qr', 'reapply', 'testimonials.edit', 'announcements.publish', 'contact-messages.reply'], true))
        ->mapWithKeys(fn (string $name) => ["{$portal}.{$name}" => ["{$portal}.{$name}"]])
        ->all();
}

dataset('member routes', fn () => portalRouteNames('member'));
dataset('admin routes', fn () => portalRouteNames('admin'));

test('guests are redirected to login from member routes', function (string $route) {
    $this->get(portalUrl($route))->assertRedirect(route('login'));
})->with('member routes');

test('guests are redirected to login from admin routes', function (string $route) {
    $this->get(portalUrl($route))->assertRedirect(route('login'));
})->with('admin routes');

test('a member can open member routes', function (string $route) {
    $user = userWithRoles(RoleEnum::USER);
    MemberProfile::factory()->probationary()->create([
        'user_id' => $user->id,
        'membership_number' => fake()->unique()->numberBetween(1, 99999),
    ]);

    $this->actingAs($user)
        ->get(portalUrl($route))
        ->assertOk();
})->with('member routes');

test('a member is forbidden from admin routes', function (string $route) {
    $this->actingAs(userWithRoles(RoleEnum::USER))
        ->get(portalUrl($route))
        ->assertForbidden();
})->with('admin routes');

test('admins and super admins can open admin routes', function (RoleEnum $role, string $route) {
    $this->actingAs(userWithRoles($role))
        ->get(portalUrl($route))
        ->assertOk();
})->with([RoleEnum::ADMIN, RoleEnum::SUPER_ADMIN])->with('admin routes');

test('admins and super admins are forbidden from member routes', function (RoleEnum $role, string $route) {
    $this->actingAs(userWithRoles($role))
        ->get(portalUrl($route))
        ->assertForbidden();
})->with([RoleEnum::ADMIN, RoleEnum::SUPER_ADMIN])->with('member routes');

test('users without a portal role are forbidden from both portals', function (RoleEnum $role, string $route) {
    $this->actingAs(userWithRoles($role))
        ->get(portalUrl($route))
        ->assertForbidden();
})->with([RoleEnum::EDITOR, RoleEnum::AUTHOR, RoleEnum::VIEWER])
    ->with(['member.dashboard', 'admin.dashboard']);

test('a user with no role at all is forbidden from both portals', function (string $route) {
    $this->actingAs(User::factory()->create())
        ->get(portalUrl($route))
        ->assertForbidden();
})->with(['member.dashboard', 'admin.dashboard']);

test('a user holding roles from both portals resolves to admin only', function () {
    $user = userWithRoles(RoleEnum::USER, RoleEnum::ADMIN);

    expect($user->portal())->toBe(PortalEnum::ADMIN);

    $this->actingAs($user)->get(route('admin.dashboard'))->assertOk();
    $this->actingAs($user)->get(route('member.dashboard'))->assertForbidden();
});

test('the shared portal prop reflects the user role', function (RoleEnum $role, ?string $portal, string $route) {
    $this->actingAs(userWithRoles($role))
        ->get(portalUrl($route))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('portal', $portal));
})->with([
    'member' => [RoleEnum::USER, 'member', 'member.dashboard'],
    'admin' => [RoleEnum::ADMIN, 'admin', 'admin.dashboard'],
    'super admin' => [RoleEnum::SUPER_ADMIN, 'admin', 'admin.dashboard'],
]);

test('existing access-control routes keep their permission-based protection', function () {
    $this->actingAs(userWithRoles(RoleEnum::USER))
        ->get(route('admin.users.index'))
        ->assertForbidden();

    $this->actingAs(userWithRoles(RoleEnum::ADMIN))
        ->get(route('admin.users.index'))
        ->assertOk();
});

test('every portal and public route points at an existing page component', function () {
    $found = 0;

    foreach (['member', 'admin', 'public'] as $file) {
        preg_match_all("/'((?:member|admin|public)\/[^']+)'/", file_get_contents(base_path("routes/{$file}.php")), $matches);

        $found += count($matches[1]);

        foreach ($matches[1] as $component) {
            expect(file_exists(resource_path("js/pages/{$component}.tsx")))
                ->toBeTrue("Missing page component: {$component}");
        }
    }

    // Member pages are all rendered by controllers now, so not every file has one.
    expect($found)->toBeGreaterThan(0);
});

test('public pages are reachable by guests', function (string $uri) {
    $this->seed(TeamMemberSeeder::class);
    $this->get($uri)->assertOk();
})->with(['/', '/about', '/membership', '/campaigns', '/campaigns/c-001', '/about/founders/khadija-gibson-white', '/about/founders/omby-nyongole', '/announcements', '/testimonials', '/faq', '/contact', '/privacy-policy', '/terms-and-conditions']);

test('forbidden and missing pages render the Inertia error page', function () {
    $this->actingAs(userWithRoles(RoleEnum::USER))
        ->get(route('admin.dashboard'))
        ->assertForbidden()
        ->assertInertia(fn (Assert $page) => $page
            ->component('errors/error')
            ->where('status', 403)
            ->where('homeUrl', route('member.dashboard', absolute: false)));

    $this->get('/definitely-not-a-page')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('errors/error')->where('status', 404));
});

test('detail pages render their component with the id prop', function (string $uri, string $component, ?RoleEnum $role) {
    if ($role === RoleEnum::USER) {
        $user = userWithRoles($role);
        MemberProfile::factory()->probationary()->create([
            'user_id' => $user->id,
            'membership_number' => fake()->unique()->numberBetween(1, 99999),
        ]);
        $request = $this->actingAs($user);
    } else {
        $request = $role ? $this->actingAs(userWithRoles($role)) : $this;
    }

    $request->get($uri)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component)->where('id', 'x-1'));
})->with([
    'public campaign' => ['/campaigns/x-1', 'public/campaigns/show', null],
    'member receipt' => ['/member/receipts/x-1', 'member/receipts/show', RoleEnum::USER],
]);
