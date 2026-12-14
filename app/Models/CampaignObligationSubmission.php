<?php

namespace App\Models;

use Database\Factories\CampaignObligationSubmissionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'campaign_obligation_id', 'amount_cents', 'paid_at', 'reference',
    'proof_path', 'original_name', 'status', 'submitted_at', 'note',
])]
class CampaignObligationSubmission extends Model
{
    /** @use HasFactory<CampaignObligationSubmissionFactory> */
    use HasFactory;

    public const DISK = 'local';

    public const STATUS_SUBMITTED = 'submitted';

    public const STATUS_SUPERSEDED = 'superseded';

    /**
     * @return BelongsTo<CampaignObligation, $this>
     */
    public function obligation(): BelongsTo
    {
        return $this->belongsTo(CampaignObligation::class, 'campaign_obligation_id');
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
