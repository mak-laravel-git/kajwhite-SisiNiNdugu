<?php

namespace App\Models;

use Database\Factories\JoiningFeeSubmissionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'joining_fee_obligation_id', 'amount_cents', 'paid_at', 'reference',
    'proof_path', 'original_name', 'status', 'submitted_at',
])]
class JoiningFeeSubmission extends Model
{
    /** @use HasFactory<JoiningFeeSubmissionFactory> */
    use HasFactory;

    public const DISK = 'local';

    public const STATUS_SUBMITTED = 'submitted';

    public const STATUS_SUPERSEDED = 'superseded';

    /**
     * @return BelongsTo<JoiningFeeObligation, $this>
     */
    public function obligation(): BelongsTo
    {
        return $this->belongsTo(JoiningFeeObligation::class, 'joining_fee_obligation_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'paid_at' => 'date',
            'submitted_at' => 'datetime',
        ];
    }
}
