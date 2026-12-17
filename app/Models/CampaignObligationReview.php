<?php

namespace App\Models;

use Database\Factories\CampaignObligationReviewFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Who verified or rejected a contribution payment. Kept for every decision, so
 * a rejection is still on record after the member submits again.
 */
#[Fillable(['campaign_obligation_id', 'submission_id', 'reviewer_id', 'reviewer_role', 'action', 'reason'])]
class CampaignObligationReview extends Model
{
    /** @use HasFactory<CampaignObligationReviewFactory> */
    use HasFactory;

    public const ROLE_ADMIN = 'admin';

    /** The member whose claim the campaign was raised for. */
    public const ROLE_FAMILY = 'family';

    public const ACTION_VERIFIED = 'verified';

    public const ACTION_REJECTED = 'rejected';

    /**
     * @return BelongsTo<CampaignObligation, $this>
     */
    public function obligation(): BelongsTo
    {
        return $this->belongsTo(CampaignObligation::class, 'campaign_obligation_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }
}
