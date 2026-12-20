<?php

namespace App\Models;

use App\Support\PhoneNumber;
use Database\Factories\NextOfKinFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['member_profile_id', 'name', 'relationship', 'phone'])]
class NextOfKin extends Model
{
    /** @use HasFactory<NextOfKinFactory> */
    use HasFactory;

    /**
     * Relationships a member can name for their next of kin.
     *
     * @var list<string>
     */
    public const RELATIONSHIPS = ['Spouse', 'Child', 'Brother', 'Sister', 'Mother', 'Father', 'Other'];

    protected $table = 'next_of_kin';

    /**
     * @return Attribute<string|null, string|null>
     */
    protected function phone(): Attribute
    {
        return Attribute::set(fn (?string $value): ?string => PhoneNumber::normalize($value) ?? $value);
    }

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }
}
