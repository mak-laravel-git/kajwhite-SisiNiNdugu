<?php

namespace App\Models;

use App\Enums\TeamSectionEnum;
use Database\Factories\TeamMemberFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

#[Fillable([
    'section', 'slug', 'name', 'role', 'headline', 'bio', 'quote', 'focus_areas',
    'photo_path', 'photo_url', 'sort_order', 'is_published',
])]
class TeamMember extends Model
{
    /** @use HasFactory<TeamMemberFactory> */
    use HasFactory;

    /** Uploaded photos are served through a route, so no storage:link is needed. */
    public const DISK = 'local';

    public const PHOTO_MAX_KB = 5120;

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    /** A profile page only makes sense when there is a biography to show. */
    public function hasProfile(): bool
    {
        return count($this->bio ?? []) > 0;
    }

    public function initials(): string
    {
        return Str::of($this->name)
            ->explode(' ')
            ->filter()
            ->take(2)
            ->map(fn (string $word): string => Str::upper(Str::substr($word, 0, 1)))
            ->implode('');
    }

    /** Uploaded photo first, then a bundled image path (used by the seeder). */
    public function photoSrc(): ?string
    {
        if ($this->photo_path !== null) {
            return route('public.team.photo', $this).'?v='.$this->updated_at?->timestamp;
        }

        return $this->photo_url;
    }

    /**
     * @param  Builder<TeamMember>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_published', true);
    }

    /**
     * @param  Builder<TeamMember>  $query
     */
    #[Scope]
    protected function inSection(Builder $query, TeamSectionEnum $section): void
    {
        $query->where('section', $section->value);
    }

    /**
     * @param  Builder<TeamMember>  $query
     */
    #[Scope]
    protected function ordered(Builder $query): void
    {
        $query->orderBy('sort_order')->orderBy('id');
    }

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'section' => TeamSectionEnum::class,
            'bio' => 'array',
            'focus_areas' => 'array',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
