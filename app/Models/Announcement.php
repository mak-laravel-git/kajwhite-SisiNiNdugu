<?php

namespace App\Models;

use App\Enums\AnnouncementStatusEnum;
use Database\Factories\AnnouncementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'title', 'deceased_name', 'date_of_death', 'description', 'photo_path',
    'campaign_id', 'status', 'published_at', 'created_by',
])]
class Announcement extends Model
{
    /** @use HasFactory<AnnouncementFactory> */
    use HasFactory;

    /** Private disk: a draft's photo must not be reachable by URL. */
    public const DISK = 'local';

    public const PHOTO_MAX_KB = 5120;

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function isPublished(): bool
    {
        return $this->status === AnnouncementStatusEnum::PUBLISHED;
    }

    /**
     * @param  Builder<Announcement>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('status', AnnouncementStatusEnum::PUBLISHED);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => AnnouncementStatusEnum::class,
            'date_of_death' => 'date',
            'published_at' => 'datetime',
        ];
    }
}
