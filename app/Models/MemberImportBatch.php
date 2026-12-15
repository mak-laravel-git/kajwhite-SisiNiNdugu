<?php

namespace App\Models;

use Database\Factories\MemberImportBatchFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One uploaded member spreadsheet: previewed first, imported only on confirm.
 */
#[Fillable([
    'file_name', 'stored_path', 'uploaded_by', 'status', 'detected_columns',
    'total_rows', 'imported_at',
])]
class MemberImportBatch extends Model
{
    /** @use HasFactory<MemberImportBatchFactory> */
    use HasFactory;

    public const STATUS_PREVIEWED = 'previewed';

    public const STATUS_IMPORTED = 'imported';

    /**
     * @return HasMany<MemberImportRow, $this>
     */
    public function rows(): HasMany
    {
        return $this->hasMany(MemberImportRow::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'detected_columns' => 'array',
            'imported_at' => 'datetime',
        ];
    }
}
