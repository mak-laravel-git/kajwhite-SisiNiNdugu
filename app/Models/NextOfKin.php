<?php

namespace App\Models;

use Database\Factories\NextOfKinFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['member_profile_id', 'name', 'relationship', 'phone'])]
class NextOfKin extends Model
{
    /** @use HasFactory<NextOfKinFactory> */
    use HasFactory;

    protected $table = 'next_of_kin';

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }
}
