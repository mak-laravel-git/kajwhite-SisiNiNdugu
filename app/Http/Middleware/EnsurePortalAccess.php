<?php

namespace App\Http\Middleware;

use App\Enums\PortalEnum;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePortalAccess
{
    /**
     * Allow the request only when the authenticated user belongs to the
     * given portal (usage: `portal:admin` or `portal:member`).
     *
     * Spatie's `role:` middleware is intentionally not used: `Gate::before`
     * does not bypass it, so it would lock super-admins out of the admin portal.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string $portal): Response
    {
        $required = PortalEnum::from($portal);

        abort_unless($request->user()?->portal() === $required, 403);

        return $next($request);
    }
}
