<?php

namespace App\Policies;

use App\Enums\TestimonialStatusEnum;
use App\Models\Testimonial;
use App\Models\User;

class TestimonialPolicy
{
    /**
     * A member may change or withdraw their own testimonial until it is reviewed.
     */
    public function manage(User $user, Testimonial $testimonial): bool
    {
        return $testimonial->status === TestimonialStatusEnum::PENDING
            && $testimonial->member_profile_id === $user->memberProfile?->id;
    }
}
