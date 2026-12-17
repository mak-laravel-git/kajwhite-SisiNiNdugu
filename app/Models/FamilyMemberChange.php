<?php

namespace App\Models;

use App\Enums\FamilyRelationshipEnum;
use Database\Factories\FamilyMemberChangeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One entry in the permanent history of a family record. Never edited or deleted. */
#[Fillable(['family_member_id', 'member_profile_id', 'action', 'source', 'old_name', 'old_relationship', 'new_name', 'new_relationship', 'changed_by', 'approved_by', 'membership_change_request_id', 'reason'])]
class FamilyMemberChange extends Model
{
    /** @use HasFactory<FamilyMemberChangeFactory> */
    use HasFactory;

    public const UPDATED_AT = null;

    public const ACTION_ADDED = 'added';

    public const ACTION_UPDATED = 'updated';

    public const ACTION_DEACTIVATED = 'deactivated';

    public const ACTION_REACTIVATED = 'reactivated';

    public const SOURCE_REGISTRATION = 'registration';

    public const SOURCE_MEMBER = 'member';

    public const SOURCE_CHANGE_REQUEST = 'change_request';

    public const SOURCE_REAPPLICATION = 'reapplication';

    public const SOURCE_ADMIN = 'admin';

    /**
     * @return BelongsTo<FamilyMember, $this>
     */
    public function familyMember(): BelongsTo
    {
        return $this->belongsTo(FamilyMember::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'old_relationship' => FamilyRelationshipEnum::class,
            'new_relationship' => FamilyRelationshipEnum::class,
        ];
    }
}
