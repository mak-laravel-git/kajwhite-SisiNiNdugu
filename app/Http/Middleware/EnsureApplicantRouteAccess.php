<?php

namespace App\Http\Middleware;

use App\Enums\MembershipStatusEnum;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Pending/rejected applicants may only use application/profile routes.
 * Approved members (and other post-approval statuses) keep full portal access.
 */
class EnsureApplicantRouteAccess
{
    /**
     * Named routes (exact or prefix) applicants may use under member.*.
     *
     * @var list<string>
     */
    public const APPLICANT_ALLOWED = [
        'member.dashboard',
        'member.profile',
        'member.family',
        'member.next-of-kin',
        'member.membership',
        'member.joining-fee',
        // The joining fee is paid into the same SNN account as campaigns.
        'member.payments.snn-qr',
        'member.change-requests',
        'member.settings',
        'member.security',
        'member.notifications',
    ];

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $profile = $user?->memberProfile;
        $status = $profile?->membership_status;

        $isApplicant = $status === null
            || $status === MembershipStatusEnum::PENDING_APPROVAL
            || $status === MembershipStatusEnum::REJECTED;

        if (! $isApplicant) {
            return $next($request);
        }

        $routeName = $request->route()?->getName();

        if ($routeName !== null && $this->isAllowedForApplicant($routeName)) {
            return $next($request);
        }

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => 'That section is available after your membership is approved.',
        ]);

        return redirect()->route('member.dashboard');
    }

    private function isAllowedForApplicant(string $routeName): bool
    {
        foreach (self::APPLICANT_ALLOWED as $allowed) {
            if ($routeName === $allowed || str_starts_with($routeName, $allowed.'.')) {
                return true;
            }
        }

        return false;
    }
}
