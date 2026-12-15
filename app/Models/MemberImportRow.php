<?php

namespace App\Models;

use Database\Factories\MemberImportRowFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A spreadsheet row, normalised and classified before any member exists.
 */
#[Fillable([
    'member_import_batch_id', 'row_number', 'status', 'membership_number',
    'name', 'email', 'errors', 'payload', 'member_profile_id', 'activation_sent_at',
])]
class MemberImportRow extends Model
{
    /** @use HasFactory<MemberImportRowFactory> */
    use HasFactory;

    public const STATUS_READY = 'ready';

    public const STATUS_DUPLICATE = 'duplicate';

    public const STATUS_INVALID = 'invalid';

    public const STATUS_IMPORTED = 'imported';

    /**
     * @return BelongsTo<MemberImportBatch, $this>
     */
    public function batch(): BelongsTo
    {
        return $this->belongsTo(MemberImportBatch::class, 'member_import_batch_id');
    }

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'errors' => 'array',
            'payload' => 'array',
            'activation_sent_at' => 'datetime',
        ];
    }
}
