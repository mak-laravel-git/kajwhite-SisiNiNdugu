<?php

use App\Http\Middleware\BlockTerminatedMembers;
use App\Http\Middleware\DenyRequest;
use App\Http\Middleware\EnsureApplicantRouteAccess;
use App\Http\Middleware\EnsurePortalAccess;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Support\PortalRedirector;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Spatie\Permission\Middleware\PermissionMiddleware;
use Spatie\Permission\Middleware\RoleMiddleware;
use Spatie\Permission\Middleware\RoleOrPermissionMiddleware;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            BlockTerminatedMembers::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        // Spatie middleware aliases
        $middleware->alias([
            'role' => RoleMiddleware::class,
            'permission' => PermissionMiddleware::class,
            'role_or_permission' => RoleOrPermissionMiddleware::class,
            'portal' => EnsurePortalAccess::class,
            'applicant' => EnsureApplicantRouteAccess::class,
            'deny' => DenyRequest::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            $status = $response->getStatusCode();
            $renderable = in_array($status, [403, 404], true)
                || (in_array($status, [500, 503], true) && app()->isProduction());

            if (! $renderable || ($request->expectsJson() && ! $request->header('X-Inertia'))) {
                return $response;
            }

            return Inertia::render('errors/error', [
                'status' => $status,
                'homeUrl' => $request->user() ? PortalRedirector::home($request->user()) : '/',
            ])->toResponse($request)->setStatusCode($status);
        });
    })->create();
