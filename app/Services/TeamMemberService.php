<?php

namespace App\Services;

use App\Enums\TeamSectionEnum;
use App\Models\AdminActivity;
use App\Models\TeamMember;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class TeamMemberService
{
    /**
     * @return Collection<int, TeamMember>
     */
    public function published(TeamSectionEnum $section): Collection
    {
        return TeamMember::query()->published()->inSection($section)->ordered()->get();
    }

    /**
     * @return Collection<int, TeamMember>
     */
    public function all(): Collection
    {
        return TeamMember::query()->orderBy('section')->ordered()->get();
    }

    /**
     * @param  array<string, mixed>  $data  validated form data
     */
    public function create(array $data, User $admin, ?UploadedFile $photo = null): TeamMember
    {
        $member = TeamMember::create([
            ...$this->attributes($data),
            'slug' => $this->uniqueSlug((string) $data['name']),
            'photo_path' => $photo?->store('team', TeamMember::DISK),
        ]);

        $this->recordActivity($admin, 'Added team member', $member);

        return $member;
    }

    /**
     * @param  array<string, mixed>  $data  validated form data
     */
    public function update(
        TeamMember $member,
        array $data,
        User $admin,
        ?UploadedFile $photo = null,
        bool $removePhoto = false,
    ): void {
        $previous = $member->photo_path;
        $path = match (true) {
            $photo !== null => $photo->store('team', TeamMember::DISK),
            $removePhoto => null,
            default => $previous,
        };

        $attributes = [...$this->attributes($data), 'photo_path' => $path];

        if ($photo !== null || $removePhoto) {
            $attributes['photo_url'] = null;
        }

        $member->update($attributes);

        if ($previous !== null && $previous !== $path) {
            Storage::disk(TeamMember::DISK)->delete($previous);
        }

        $this->recordActivity($admin, 'Updated team member', $member);
    }

    public function delete(TeamMember $member, User $admin): void
    {
        if ($member->photo_path !== null) {
            Storage::disk(TeamMember::DISK)->delete($member->photo_path);
        }

        $this->recordActivity($admin, 'Removed team member', $member);
        $member->delete();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data): array
    {
        return [
            'section' => $data['section'],
            'name' => $data['name'],
            'role' => $this->blankToNull($data['role'] ?? null),
            'headline' => $this->blankToNull($data['headline'] ?? null),
            'bio' => $this->paragraphs($data['bio'] ?? null),
            'quote' => $this->blankToNull($data['quote'] ?? null),
            'focus_areas' => $this->lines($data['focusAreas'] ?? null),
            'sort_order' => (int) ($data['sortOrder'] ?? 0),
            'is_published' => (bool) ($data['isPublished'] ?? true),
        ];
    }

    private function blankToNull(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }

    /**
     * Paragraphs are separated by a blank line.
     *
     * @return list<string>|null
     */
    private function paragraphs(?string $text): ?array
    {
        $parts = preg_split('/\R{2,}/', trim((string) $text)) ?: [];
        $parts = array_values(array_filter(array_map('trim', $parts), fn (string $p): bool => $p !== ''));

        return $parts === [] ? null : $parts;
    }

    /**
     * One item per line.
     *
     * @return list<string>|null
     */
    private function lines(?string $text): ?array
    {
        $parts = preg_split('/\R/', trim((string) $text)) ?: [];
        $parts = array_values(array_filter(array_map('trim', $parts), fn (string $p): bool => $p !== ''));

        return $parts === [] ? null : $parts;
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'member';
        $slug = $base;
        $n = 2;

        while (TeamMember::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$n++;
        }

        return $slug;
    }

    private function recordActivity(User $admin, string $action, TeamMember $member): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => $member->name,
        ]);
    }
}
