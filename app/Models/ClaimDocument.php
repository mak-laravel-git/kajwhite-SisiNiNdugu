<?php

namespace App\Models;

use Database\Factories\ClaimDocumentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['claim_id', 'original_name', 'path', 'mime_type', 'size', 'uploaded_by'])]
class ClaimDocument extends Model
{
    /** @use HasFactory<ClaimDocumentFactory> */
    use HasFactory;

    /** Private disk: claim evidence is never publicly reachable. */
    public const DISK = 'local';

    /**
     * @return BelongsTo<Claim, $this>
     */
    public function claim(): BelongsTo
    {
        return $this->belongsTo(Claim::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
