<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * Decides where an authenticated user lands: their own portal dashboard,
 * or the generic dashboard when their roles map to no portal.
 */
final class PortalRedirector
{
    /**
     * Absolute-path URL of the dashboard this user should land on.
     */
    public static function home(?User $user): string
    {
        $portal = $user?->portal();

        return route($portal?->homeRoute() ?? 'dashboard', absolute: false);
    }

    /**
     * Redirect after authentication. A previously intended URL is honoured
     * unless it points into the other portal, which would only end in a 403.
     */
    public static function redirectAfterAuth(Request $request, ?User $user): RedirectResponse
    {
        $intended = $request->session()->pull('url.intended');

        if (is_string($intended) && ! self::pointsToForbiddenPortal($intended, $user)) {
            // Path-only so localhost vs 127.0.0.1 (or port) never drops the session cookie.
            return redirect()->to(self::toAppPath($intended));
        }

        return redirect()->to(self::home($user));
    }

    private static function pointsToForbiddenPortal(string $url, ?User $user): bool
    {
        $portal = $user?->portal();

        if ($portal === null) {
            return false;
        }

        $path = trim((string) parse_url($url, PHP_URL_PATH), '/');
        $forbidden = $portal->opposite()->prefix();

        return $path === $forbidden || str_starts_with($path, $forbidden.'/');
    }

    /**
     * Prefer a same-origin relative path for post-login redirects.
     */
    private static function toAppPath(string $url): string
    {
        if (str_starts_with($url, '/')) {
            return $url;
        }

        $path = parse_url($url, PHP_URL_PATH);
        $query = parse_url($url, PHP_URL_QUERY);

        if (! is_string($path) || $path === '') {
            return '/';
        }

        return is_string($query) && $query !== '' ? $path.'?'.$query : $path;
    }
}
