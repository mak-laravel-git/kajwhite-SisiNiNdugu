<?php

namespace App\Http\Requests\Admin;

use App\Concerns\MemberRegistrationRules;
use App\Concerns\ProfileValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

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
            'existing_member' => ['sometimes', 'boolean'],
            'membership_number' => [
                'exclude_unless:existing_member,true', 'required', 'integer', 'min:1',
                Rule::unique('member_profiles', 'membership_number'),
            ],
            'joined_at' => ['exclude_unless:existing_member,true', 'required', 'date', 'before_or_equal:today'],
        ];
    }
}
