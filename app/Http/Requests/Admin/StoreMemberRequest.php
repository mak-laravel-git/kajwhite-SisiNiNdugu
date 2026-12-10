<?php

namespace App\Http\Requests\Admin;

use App\Concerns\MemberRegistrationRules;
use App\Concerns\ProfileValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreMemberRequest extends FormRequest
{
    use MemberRegistrationRules, ProfileValidationRules;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        $memberRules = $this->memberRegistrationRules();
        unset($memberRules['accept_privacy'], $memberRules['accept_terms']);

        return [
            ...$this->profileRules(),
            ...$memberRules,
        ];
    }
}
