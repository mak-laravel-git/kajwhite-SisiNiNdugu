<?php

namespace App\Services;

use App\Enums\MembershipStatusEnum;
use App\Enums\TestimonialStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\Testimonial;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\TestimonialReviewedNotification;
use App\Support\AdminNotifier;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TestimonialService
{
    private const ADMIN_PER_PAGE = 15;

    private const PUBLIC_PER_PAGE = 12;

    /**
     * Why this member cannot write a new testimonial now, or null when they can.
     */
    public function blockedReason(?MemberProfile $profile): ?string
    {
        if ($profile?->membership_status !== MembershipStatusEnum::APPROVED) {
            return 'Only approved members in good standing can write a testimonial.';
        }

        $pending = Testimonial::query()
            ->where('member_profile_id', $profile->id)
            ->where('status', TestimonialStatusEnum::PENDING)
            ->exists();

        return $pending
            ? 'You already have a testimonial waiting for review. You can edit it until it is reviewed.'
            : null;
    }

    /**
     * @throws ValidationException
     */
    public function submit(MemberProfile $profile, string $content): Testimonial
    {
        return DB::transaction(function () use ($profile, $content): Testimonial {
            // Locking the profile stops two quick submits both passing the check.
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->firstOrFail();
            $blocked = $this->blockedReason($locked);

            if ($blocked !== null) {
                throw ValidationException::withMessages(['content' => $blocked]);
            }

            $testimonial = Testimonial::create([
                'member_profile_id' => $locked->id,
                'content' => $content,
                'status' => TestimonialStatusEnum::PENDING,
            ]);

            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::TESTIMONIAL,
                $locked->user->name,
                route('admin.testimonials.index', absolute: false),
            ));

            return $testimonial;
        });
    }

    /**
     * @return bool false when it has been reviewed in the meantime
     */
    public function update(Testimonial $testimonial, string $content): bool
    {
        return Testimonial::query()
            ->whereKey($testimonial->getKey())
            ->where('status', TestimonialStatusEnum::PENDING)
            ->update(['content' => $content]) === 1;
    }

    /**
     * @return bool false when it has been reviewed in the meantime
     */
    public function withdraw(Testimonial $testimonial): bool
    {
        return Testimonial::query()
            ->whereKey($testimonial->getKey())
            ->where('status', TestimonialStatusEnum::PENDING)
            ->delete() === 1;
    }

    public function approve(Testimonial $testimonial, User $admin): bool
    {
        return $this->transition($testimonial, $admin, TestimonialStatusEnum::APPROVED, [
            TestimonialStatusEnum::PENDING,
            TestimonialStatusEnum::REJECTED,
            TestimonialStatusEnum::HIDDEN,
        ], 'Approved testimonial');
    }

    public function reject(Testimonial $testimonial, User $admin, ?string $feedback = null): bool
    {
        return $this->transition($testimonial, $admin, TestimonialStatusEnum::REJECTED, [
            TestimonialStatusEnum::PENDING,
        ], 'Rejected testimonial', $feedback);
    }

    public function hide(Testimonial $testimonial, User $admin): bool
    {
        return $this->transition($testimonial, $admin, TestimonialStatusEnum::HIDDEN, [
            TestimonialStatusEnum::APPROVED,
        ], 'Hid testimonial');
    }

    public function remove(Testimonial $testimonial, User $admin): void
    {
        DB::transaction(function () use ($testimonial, $admin): void {
            $testimonial->loadMissing('memberProfile.user');
            $this->recordActivity($admin, 'Removed testimonial', $testimonial);
            $testimonial->delete();
        });
    }

    /**
     * @return LengthAwarePaginator<int, Testimonial>
     */
    public function paginateAdmin(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return Testimonial::query()
            ->with('memberProfile.user')
            ->when(
                TestimonialStatusEnum::tryFrom($status) !== null,
                fn (Builder $query) => $query->where('status', $status),
            )
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('content', 'like', "%{$search}%")
                        ->orWhereHas('memberProfile.user', fn (Builder $user) => $user->where('name', 'like', "%{$search}%"));
                });
            })
            ->latest()
            ->latest('id')
            ->paginate(self::ADMIN_PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return Collection<int, Testimonial>
     */
    public function forMember(MemberProfile $profile): Collection
    {
        return Testimonial::query()
            ->where('member_profile_id', $profile->id)
            ->latest()
            ->latest('id')
            ->get();
    }

    /**
     * @return LengthAwarePaginator<int, Testimonial>
     */
    public function paginatePublic(): LengthAwarePaginator
    {
        return $this->publicQuery()->paginate(self::PUBLIC_PER_PAGE);
    }

    /**
     * @return Collection<int, Testimonial>
     */
    public function latestPublic(int $limit = 3): Collection
    {
        return $this->publicQuery()->limit($limit)->get();
    }

    /**
     * @return Builder<Testimonial>
     */
    private function publicQuery(): Builder
    {
        return Testimonial::query()
            ->publiclyVisible()
            ->with('memberProfile.user')
            ->latest('published_at')
            ->latest('id');
    }

    /**
     * Move a testimonial to a new status, only from the listed ones. The member
     * is emailed when a pending one is approved or rejected.
     *
     * @param  list<TestimonialStatusEnum>  $from
     */
    private function transition(
        Testimonial $testimonial,
        User $admin,
        TestimonialStatusEnum $to,
        array $from,
        string $action,
        ?string $feedback = null,
    ): bool {
        return DB::transaction(function () use ($testimonial, $admin, $to, $from, $action, $feedback): bool {
            $locked = Testimonial::query()->whereKey($testimonial->getKey())->lockForUpdate()->first();

            if ($locked === null || ! in_array($locked->status, $from, true)) {
                return false;
            }

            $wasPending = $locked->status === TestimonialStatusEnum::PENDING;

            $locked->update([
                'status' => $to,
                'feedback' => $to === TestimonialStatusEnum::REJECTED ? $feedback : null,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                // Keeps the first publication date through hide and re-approve.
                'published_at' => $to === TestimonialStatusEnum::APPROVED
                    ? $locked->published_at ?? now()
                    : $locked->published_at,
            ]);

            $locked->loadMissing('memberProfile.user');
            $this->recordActivity($admin, $action, $locked);

            if ($wasPending) {
                $locked->memberProfile->user->notify(
                    new TestimonialReviewedNotification($to === TestimonialStatusEnum::APPROVED),
                );
            }

            return true;
        });
    }

    private function recordActivity(User $admin, string $action, Testimonial $testimonial): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => $testimonial->memberProfile?->user?->name ?? 'Member',
        ]);
    }
}
