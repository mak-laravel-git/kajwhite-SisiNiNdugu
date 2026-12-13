<?php

namespace App\Models;

use App\Enums\ChangeRequestStatusEnum;
use Database\Factories\MembershipChangeRequestFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'member_profile_id', 'requested_by', 'reviewed_by', 'message', 'proposed',
    'status', 'admin_response', 'resolved_at',
])]
class MembershipChangeRequest extends Model
{
    /** @use HasFactory<MembershipChangeRequestFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'proposed' => 'array',
            'status' => ChangeRequestStatusEnum::class,
            'resolved_at' => 'datetime',
        ];
    }
}
