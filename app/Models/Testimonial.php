<?php

namespace App\Models;

use App\Enums\MembershipStatusEnum;
use App\Enums\TestimonialStatusEnum;
use Database\Factories\TestimonialFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

#[Fillable([
    'member_profile_id', 'content', 'status', 'feedback',
    'reviewed_by', 'reviewed_at', 'published_at',
])]
class Testimonial extends Model
{
    /** @use HasFactory<TestimonialFactory> */
    use HasFactory;

    public const MIN_LENGTH = 20;

    public const MAX_LENGTH = 1000;

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * What the public website may show: approved, and written by someone who
     * has not since been removed or terminated.
     *
     * @param  Builder<Testimonial>  $query
     */
    #[Scope]
    protected function publiclyVisible(Builder $query): void
    {
        $query->where('status', TestimonialStatusEnum::APPROVED)
            ->whereHas('memberProfile', fn (Builder $profile) => $profile->whereNotIn('membership_status', [
                MembershipStatusEnum::REMOVED,
                MembershipStatusEnum::TERMINATED,
            ]));
    }

    /**
     * The name shown in public: first name and last initial ("Brendan W.").
     */
    public function authorDisplayName(): string
    {
        $parts = preg_split('/\s+/', trim((string) $this->memberProfile?->user?->name), -1, PREG_SPLIT_NO_EMPTY);

        if ($parts === [] || $parts === false) {
            return 'SNN Member';
        }

        return count($parts) === 1
            ? $parts[0]
            : $parts[0].' '.Str::upper(Str::substr(end($parts), 0, 1)).'.';
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => TestimonialStatusEnum::class,
            'reviewed_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }
}
