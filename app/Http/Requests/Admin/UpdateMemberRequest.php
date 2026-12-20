<?php

namespace App\Http\Requests\Admin;

use App\Concerns\ProfileValidationRules;
use App\Models\MemberProfile;
use App\Rules\PhoneNumber;
use App\Support\DmvStates;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMemberRequest extends FormRequest
{
    use ProfileValidationRules;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, ValidationRule|array<mixed>|string>>
     */
    public function rules(): array
    {
        /** @var MemberProfile $member */
        $member = $this->route('member');

        return [
            ...$this->profileRules($member->user_id),
            'phone' => ['nullable', 'string', 'max:30', new PhoneNumber],
            'state' => ['nullable', 'string', Rule::in(DmvStates::values())],
            'city' => ['nullable', 'string', 'max:100'],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ];
    }
}
