<?php

namespace App\Models;

use Database\Factories\ClaimPaymentDetailFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * The family's Zelle details for a claim. Sensitive: kept out of ClaimResource
 * and only serialised through ClaimPaymentDetailService.
 */
#[Fillable([
    'claim_id', 'account_holder_name', 'zelle_contact', 'bank_name', 'relationship',
    'note', 'qr_path', 'qr_original_name', 'verified_by', 'verified_at',
])]
class ClaimPaymentDetail extends Model
{
    /** @use HasFactory<ClaimPaymentDetailFactory> */
    use HasFactory;

    /** Private disk: the QR code is as sensitive as the number itself. */
    public const DISK = 'local';

    /**
     * @return BelongsTo<Claim, $this>
     */
    public function claim(): BelongsTo
    {
        return $this->belongsTo(Claim::class);
    }

    public function isVerified(): bool
    {
        return $this->verified_at !== null;
    }

    /**
     * Identifies exactly what an admin reviewed, so a change made in between
     * cannot be verified by accident.
     */
    public function fingerprint(): string
    {
        return hash('sha256', (string) json_encode([
            $this->account_holder_name,
            $this->zelle_contact,
            $this->bank_name,
            $this->relationship,
            $this->note,
            $this->qr_path,
        ]));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'account_holder_name' => 'encrypted',
            'zelle_contact' => 'encrypted',
            'bank_name' => 'encrypted',
            'note' => 'encrypted',
            'verified_at' => 'datetime',
        ];
    }
}
