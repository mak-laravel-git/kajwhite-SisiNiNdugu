<?php

namespace App\Http\Middleware;

use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * A permanently removed member keeps their record but cannot use the account,
 * however they signed in.
 */
class BlockTerminatedMembers
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->memberProfile?->membership_status !== MembershipStatusEnum::TERMINATED
            || $user->hasAnyRole([RoleEnum::ADMIN->value, RoleEnum::SUPER_ADMIN->value])) {
            return $next($request);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->withErrors([
            'email' => 'This membership has been permanently removed. Contact Sisi Ni Ndugu.',
        ]);
    }
}
