<?php

namespace App\Enums;

enum EligibilityStatusEnum: string
{
    case NONE = 'none';
    case PROBATIONARY = 'probationary';
    case ELIGIBLE = 'eligible';
    case NOT_ELIGIBLE = 'not_eligible';
}
