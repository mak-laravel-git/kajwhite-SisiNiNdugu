<?php

namespace App\Enums;

enum ClaimDocumentSourceEnum: string
{
    case Initial = 'initial';
    case InformationReply = 'information_reply';

    public function label(): string
    {
        return match ($this) {
            self::Initial => 'Original submission',
            self::InformationReply => 'Additional information',
        };
    }
}
