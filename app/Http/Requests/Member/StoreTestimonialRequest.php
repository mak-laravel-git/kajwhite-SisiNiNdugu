<?php

namespace App\Http\Requests\Member;

use App\Models\Testimonial;
use Illuminate\Foundation\Http\FormRequest;

class StoreTestimonialRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'content' => ['required', 'string', 'min:'.Testimonial::MIN_LENGTH, 'max:'.Testimonial::MAX_LENGTH],
        ];
    }
}
