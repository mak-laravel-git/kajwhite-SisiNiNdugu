<?php

namespace App\Enums;

enum ClaimDocumentTypeEnum: string
{
    case DeathCertificate = 'death_certificate';
    case DeceasedId = 'deceased_id';
    case RelationshipProof = 'relationship_proof';

    public function label(): string
    {
        return match ($this) {
            self::DeathCertificate => 'Death certificate',
            self::DeceasedId => "Deceased person's ID",
            self::RelationshipProof => 'Proof of family relationship',
        };
    }

    /**
     * @return list<self>
     */
    public static function requiredEvidence(): array
    {
        return self::cases();
    }
}
