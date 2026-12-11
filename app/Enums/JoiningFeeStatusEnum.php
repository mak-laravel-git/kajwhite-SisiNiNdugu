<?php

namespace App\Enums;

enum JoiningFeeStatusEnum: string
{
    case UNPAID = 'unpaid';
    case SUBMITTED = 'submitted';
    case VERIFIED = 'verified';
    case REJECTED = 'rejected';
    case EXEMPT = 'exempt';
}
