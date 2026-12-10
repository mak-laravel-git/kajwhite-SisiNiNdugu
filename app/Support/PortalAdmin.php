<?php

namespace App\Support;

use App\Enums\RoleEnum;
use App\Models\User;

/**
 * Helpers for accounts that can access the admin portal (`admin` or `super-admin`).
 */
final class PortalAdmin
{
    /**
     * @return list<string>
     */
    public static function roles(): array
    {
        return [
            RoleEnum::ADMIN->value,
            RoleEnum::SUPER_ADMIN->value,
        ];
    }

    public static function count(): int
    {
        return User::role(self::roles())->count();
    }

    public static function isPortalAdmin(User $user): bool
    {
        return $user->hasAnyRole(self::roles());
    }

    /**
     * Whether deleting (or demoting) this account would leave zero portal admins.
     */
    public static function isLast(User $user): bool
    {
        return self::isPortalAdmin($user) && self::count() <= 1;
    }
}
