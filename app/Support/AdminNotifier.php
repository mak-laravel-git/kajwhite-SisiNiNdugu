<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Notifications\Notification as BaseNotification;
use Illuminate\Support\Facades\Notification;

/**
 * Sends a notification to everyone who can act in the admin portal.
 */
final class AdminNotifier
{
    public static function send(BaseNotification $notification): void
    {
        Notification::send(
            User::query()->whereHas('roles', fn (Builder $role) => $role->whereIn('name', PortalAdmin::roles()))->get(),
            $notification,
        );
    }
}
