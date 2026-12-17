<?php

namespace App\Models;

use App\Enums\FamilyRelationshipEnum;
use Database\Factories\FamilyMemberFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['member_profile_id', 'relationship', 'name', 'inactive_at', 'inactive_reason', 'inactivated_by'])]
class FamilyMember extends Model
{
    /** @use HasFactory<FamilyMemberFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @param  Builder<FamilyMember>  $query
     */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->whereNull('inactive_at');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['relationship' => FamilyRelationshipEnum::class, 'inactive_at' => 'datetime'];
    }
}
