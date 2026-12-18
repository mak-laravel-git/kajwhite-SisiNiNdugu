<?php

namespace App\Http\Middleware;

use App\Enums\ChangeRequestStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\Campaign;
use App\Models\MemberProfile;
use App\Services\SettingsService;
use App\Support\PortalRedirector;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Symfony\Component\HttpFoundation\Response;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Skip SSR for change-request pages so Vite warm-up / SSR skips cannot
     * hang the Request Change navigation or return an empty body.
     *
     * @var array<int, string>
     */
    protected $withoutSsr = [
        'member/change-requests',
        'member/change-requests/*',
        'admin/change-requests',
        'admin/change-requests/*',
    ];

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Prefer the portal home over Redirect::back() so an empty Inertia
     * response never dumps the user on `/` or an unauthenticated page.
     */
    public function onEmptyResponse(Request $request, Response $response): Response
    {
        return redirect()->to(PortalRedirector::home($request->user()));
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        $user?->load(['roles', 'permissions', 'memberProfile']);

        $profile = $user?->memberProfile;
        $membershipStatus = $profile?->membership_status?->value;
        $eligibilityStatus = $profile?->eligibility_status?->value;
        $isApprovedMember = $profile?->membership_status === MembershipStatusEnum::APPROVED;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'organization' => fn (): array => [
                ...app(SettingsService::class)->organization(),
                'logoUrl' => app(SettingsService::class)->logoUrl(),
            ],
            'snnPolicy' => fn (): array => [
                'probationDays' => MemberProfile::probationDays(),
                'reapplicationWaitDays' => MemberProfile::reapplicationWaitDays(),
                'campaignDeadlineDays' => Campaign::deadlineDays(),
                'annualFee' => app(SettingsService::class)->membershipFeeCents() / 100,
            ],
            'auth' => [
                'user' => $user ? array_merge($user->toArray(), [
                    'roles' => $user->getRoleNames(),
                    'permissions' => $user->getAllPermissions()
                        ->pluck('name'),
                    'is_super_admin' => $user->hasRole('super-admin'),
                ]) : null,
            ],
            'portal' => $user?->portal()?->value,
            'membershipStatus' => $membershipStatus,
            'eligibilityStatus' => $eligibilityStatus,
            'isApprovedMember' => $isApprovedMember,
            'canEditMembershipInfo' => $user?->canEditMembershipInfo() ?? false,
            'hasPendingChangeRequest' => $profile
                ? $profile->changeRequests()
                    ->where('status', ChangeRequestStatusEnum::PENDING)
                    ->exists()
                : false,
            'unreadNotificationsCount' => fn (): int => $user?->unreadNotifications()->count() ?? 0,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
