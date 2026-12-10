<?php

namespace App\Enums;

enum ClaimRelationshipEnum: string
{
    case SELF = 'self';
    case SPOUSE = 'spouse';
    case CHILD = 'child';
    case BROTHER = 'brother';
    case SISTER = 'sister';
    case MOTHER = 'mother';
    case FATHER = 'father';

    /**
     * Relationships a member may pick when filing a claim themselves
     * (a deceased member cannot file for their own death).
     *
     * @return list<self>
     */
    public static function forMembers(): array
    {
        return array_values(array_filter(self::cases(), fn (self $case): bool => $case !== self::SELF));
    }

    /**
     * The matching family-record relationship, when one exists.
     */
    public function familyRelationship(): ?FamilyRelationshipEnum
    {
        return FamilyRelationshipEnum::tryFrom($this->value);
    }

    public function label(): string
    {
        return $this === self::SELF ? 'Member (self)' : ucfirst($this->value);
    }
}
