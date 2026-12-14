<?php

namespace App\Enums;

enum TestimonialStatusEnum: string
{
    case PENDING = 'pending_review';
    case APPROVED = 'approved';
    case REJECTED = 'rejected';
    case HIDDEN = 'hidden';
}
