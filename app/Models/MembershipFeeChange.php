<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One change of the annual membership fee. Entries are only ever added.
 */
#[Fillable(['old_amount_cents', 'new_amount_cents', 'changed_by', 'note'])]
class MembershipFeeChange extends Model
{
    /**
     * @return BelongsTo<User, $this>
     */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
