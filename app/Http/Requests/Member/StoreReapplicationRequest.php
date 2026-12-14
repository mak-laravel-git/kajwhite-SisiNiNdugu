<?php

namespace App\Http\Requests\Member;

use App\Concerns\MemberRegistrationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreReapplicationRequest extends FormRequest
{
    use MemberRegistrationRules;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * The registration fields again, except the sign-in email and password.
     *
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            ...$this->memberRegistrationRules(),
        ];
    }
}
