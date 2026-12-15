<?php

namespace App\Models;

use Database\Factories\CampaignRevisionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * What a published campaign's amount and deadline were before a change.
 */
#[Fillable([
    'campaign_id', 'changed_by', 'old_amount_cents', 'new_amount_cents',
    'old_due_at', 'new_due_at', 'reason',
])]
class CampaignRevision extends Model
{
    /** @use HasFactory<CampaignRevisionFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function editor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'old_due_at' => 'datetime',
            'new_due_at' => 'datetime',
        ];
    }
}
