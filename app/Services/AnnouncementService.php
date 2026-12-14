<?php

namespace App\Services;

use App\Enums\AnnouncementStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Announcement;
use App\Models\Campaign;
use App\Models\User;
use App\Notifications\AnnouncementPublishedNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

class AnnouncementService
{
    private const ADMIN_PER_PAGE = 15;

    private const MEMBER_PER_PAGE = 10;

    private const PUBLIC_PER_PAGE = 9;

    /**
     * New announcements always start as a draft.
     *
     * @param  array<string, mixed>  $data  validated form data
     */
    public function create(array $data, User $admin, ?UploadedFile $photo = null): Announcement
    {
        $announcement = Announcement::create([
            ...$this->attributes($data),
            'photo_path' => $photo?->store('announcements', Announcement::DISK),
            'status' => AnnouncementStatusEnum::DRAFT,
            'created_by' => $admin->id,
        ]);

        $this->recordActivity($admin, 'Created announcement', $announcement);

        return $announcement;
    }

    /**
     * @param  array<string, mixed>  $data  validated form data
     */
    public function update(
        Announcement $announcement,
        array $data,
        User $admin,
        ?UploadedFile $photo = null,
        bool $removePhoto = false,
    ): void {
        $previous = $announcement->photo_path;
        $path = match (true) {
            $photo !== null => $photo->store('announcements', Announcement::DISK),
            $removePhoto => null,
            default => $previous,
        };

        $announcement->update([...$this->attributes($data), 'photo_path' => $path]);

        if ($previous !== null && $previous !== $path) {
            Storage::disk(Announcement::DISK)->delete($previous);
        }

        $this->recordActivity($admin, 'Updated announcement', $announcement);
    }

    /**
     * Members are emailed the first time only; publishing again after a
     * correction keeps the original date and stays quiet.
     */
    public function publish(Announcement $announcement, User $admin): bool
    {
        return $this->transition($announcement, $admin, AnnouncementStatusEnum::PUBLISHED, [
            AnnouncementStatusEnum::DRAFT,
        ], 'Published announcement');
    }

    /**
     * Back to draft, from published or from the archive.
     */
    public function unpublish(Announcement $announcement, User $admin): bool
    {
        return $this->transition($announcement, $admin, AnnouncementStatusEnum::DRAFT, [
            AnnouncementStatusEnum::PUBLISHED,
            AnnouncementStatusEnum::ARCHIVED,
        ], 'Moved announcement to draft');
    }

    public function archive(Announcement $announcement, User $admin): bool
    {
        return $this->transition($announcement, $admin, AnnouncementStatusEnum::ARCHIVED, [
            AnnouncementStatusEnum::DRAFT,
            AnnouncementStatusEnum::PUBLISHED,
        ], 'Archived announcement');
    }

    /**
     * @return LengthAwarePaginator<int, Announcement>
     */
    public function paginateAdmin(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return $this->search(Announcement::query(), $search)
            ->when(
                AnnouncementStatusEnum::tryFrom($status) !== null,
                fn (Builder $query) => $query->where('status', $status),
            )
            ->latest()
            ->latest('id')
            ->paginate(self::ADMIN_PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return LengthAwarePaginator<int, Announcement>
     */
    public function paginatePublic(string $search = ''): LengthAwarePaginator
    {
        return $this->search($this->publishedQuery(), $search)
            ->paginate(self::PUBLIC_PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return LengthAwarePaginator<int, Announcement>
     */
    public function paginateMember(): LengthAwarePaginator
    {
        return $this->publishedQuery()->paginate(self::MEMBER_PER_PAGE);
    }

    /**
     * @return Collection<int, Announcement>
     */
    public function latestPublished(int $limit = 3): Collection
    {
        return $this->publishedQuery()->limit($limit)->get();
    }

    /**
     * Campaigns an announcement may point at, plus the one it already points at.
     *
     * @return list<array{id: string, title: string}>
     */
    public function campaignOptions(?Announcement $announcement = null): array
    {
        return Campaign::query()
            ->whereIn('status', [CampaignStatusEnum::Published, CampaignStatusEnum::Closed])
            ->when(
                $announcement?->campaign_id,
                fn (Builder $query, int $id) => $query->orWhere('id', $id),
            )
            ->latest('announcement_at')
            ->get(['id', 'title'])
            ->map(fn (Campaign $campaign): array => [
                'id' => (string) $campaign->id,
                'title' => $campaign->title,
            ])
            ->values()
            ->all();
    }

    /**
     * @return Builder<Announcement>
     */
    private function publishedQuery(): Builder
    {
        return Announcement::query()
            ->published()
            ->with('campaign')
            ->latest('published_at')
            ->latest('id');
    }

    /**
     * @param  Builder<Announcement>  $query
     * @return Builder<Announcement>
     */
    private function search(Builder $query, string $search): Builder
    {
        return $query->when($search !== '', function (Builder $query) use ($search): void {
            $query->where(function (Builder $query) use ($search): void {
                $query->where('title', 'like', "%{$search}%")
                    ->orWhere('deceased_name', 'like', "%{$search}%");
            });
        });
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data): array
    {
        return [
            'title' => $data['title'],
            'deceased_name' => $data['deceasedName'],
            'date_of_death' => $data['dateOfDeath'] ?? null,
            'description' => $data['description'],
            'campaign_id' => $data['campaignId'] ?? null,
        ];
    }

    /**
     * Move an announcement to a new status, only from the listed ones.
     *
     * @param  list<AnnouncementStatusEnum>  $from
     */
    private function transition(
        Announcement $announcement,
        User $admin,
        AnnouncementStatusEnum $to,
        array $from,
        string $action,
    ): bool {
        return DB::transaction(function () use ($announcement, $admin, $to, $from, $action): bool {
            $locked = Announcement::query()->whereKey($announcement->getKey())->lockForUpdate()->first();

            if ($locked === null || ! in_array($locked->status, $from, true)) {
                return false;
            }

            $firstPublication = $to === AnnouncementStatusEnum::PUBLISHED && $locked->published_at === null;

            $locked->update([
                'status' => $to,
                'published_at' => $firstPublication ? now() : $locked->published_at,
            ]);

            $this->recordActivity($admin, $action, $locked);

            if ($firstPublication) {
                $this->notifyMembers($locked);
            }

            return true;
        });
    }

    private function notifyMembers(Announcement $announcement): void
    {
        $mail = new AnnouncementPublishedNotification($announcement->id, $announcement->deceased_name);

        User::query()
            ->whereHas('memberProfile', fn (Builder $profile) => $profile->whereIn('membership_status', [
                MembershipStatusEnum::APPROVED,
                MembershipStatusEnum::SUSPENDED,
            ]))
            ->chunkById(100, fn (Collection $members) => Notification::send($members, $mail));
    }

    private function recordActivity(User $admin, string $action, Announcement $announcement): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => $announcement->title,
        ]);
    }
}
