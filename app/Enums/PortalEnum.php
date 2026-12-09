<?php

namespace App\Enums;

enum PortalEnum: string
{
    case ADMIN = 'admin';
    case MEMBER = 'member';

    /**
     * Named route of this portal's landing dashboard.
     */
    public function homeRoute(): string
    {
        return match ($this) {
            self::ADMIN => 'admin.dashboard',
            self::MEMBER => 'member.dashboard',
        };
    }

    /**
     * URL prefix shared by every route of this portal.
     */
    public function prefix(): string
    {
        return $this->value;
    }

    /**
     * The portal that must not be reachable from this one.
     */
    public function opposite(): self
    {
        return match ($this) {
            self::ADMIN => self::MEMBER,
            self::MEMBER => self::ADMIN,
        };
    }
}
