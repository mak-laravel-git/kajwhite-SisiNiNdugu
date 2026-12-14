<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\User;
use App\Notifications\ComposedEmailNotification;
use App\Support\PortalAdmin;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Notification;

/**
 * An email an admin writes to a group of people.
 */
class ComposedEmailService
{
    public const GROUPS = [
        'all_members' => 'All members (approved and suspended)',
        'eligible' => 'Eligible members',
        'probationary' => 'Probationary members',
        'suspended' => 'Suspended members',
        'admins' => 'Administrators',
    ];

    /**
     * @return list<array{value: string, label: string, count: int}>
     */
    public function groups(): array
    {
        return collect(self::GROUPS)
            ->map(fn (string $label, string $group): array => [
                'value' => $group,
                'label' => $label,
                'count' => $this->recipients($group)->count(),
            ])
            ->values()
            ->all();
    }

    /**
     * @return int how many people the email was queued for
     */
    public function send(string $group, string $subject, string $body, User $admin): int
    {
        $mail = new ComposedEmailNotification($subject, $body);
        $sent = 0;

        $this->recipients($group)->chunkById(100, function (Collection $users) use ($mail, &$sent): void {
            Notification::send($users, $mail);
            $sent += $users->count();
        });

        if ($sent > 0) {
            AdminActivity::query()->create([
                'admin_id' => $admin->id,
                'action' => "Sent an email to {$sent} recipient(s)",
                'target' => $subject,
            ]);
        }

        return $sent;
    }

    /**
     * @return Builder<User>
     */
    private function recipients(string $group): Builder
    {
        if ($group === 'admins') {
            return User::query()->whereHas('roles', fn (Builder $role) => $role->whereIn('name', PortalAdmin::roles()));
        }

        return User::query()->whereHas('memberProfile', function (Builder $profile) use ($group): void {
            match ($group) {
                'eligible' => $profile->where('membership_status', MembershipStatusEnum::APPROVED)
                    ->where('eligibility_status', EligibilityStatusEnum::ELIGIBLE),
                'probationary' => $profile->where('membership_status', MembershipStatusEnum::APPROVED)
                    ->where('eligibility_status', EligibilityStatusEnum::PROBATIONARY),
                'suspended' => $profile->where('membership_status', MembershipStatusEnum::SUSPENDED),
                default => $profile->whereIn('membership_status', [
                    MembershipStatusEnum::APPROVED,
                    MembershipStatusEnum::SUSPENDED,
                ]),
            };
        });
    }
}
