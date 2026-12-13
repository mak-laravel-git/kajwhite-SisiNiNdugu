<?php

namespace App\Http\Requests\Member;

use App\Concerns\ImageUploadRules;
use App\Concerns\ProfileValidationRules;
use App\Support\DmvStates;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMemberProfileRequest extends FormRequest
{
    use ImageUploadRules;
    use ProfileValidationRules;

    public function authorize(): bool
    {
        return $this->user()?->canEditMembershipInfo() ?? false;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => $this->nameRules(),
            'email' => $this->emailRules($this->user()?->id),
            'phone' => ['required', 'string', 'max:30'],
            'country' => ['required', 'string', 'in:USA'],
            'state' => ['required', 'string', Rule::in(DmvStates::values())],
            'city' => ['required', 'string', 'max:100'],
            'avatar' => $this->avatarRules(),
            'remove_avatar' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->avatarMessages();
    }

    protected function prepareForValidation(): void
    {
        foreach (['name', 'email', 'phone', 'country', 'state', 'city'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => trim($this->input($field))]);
            }
        }

        if ($this->has('remove_avatar')) {
            $this->merge([
                'remove_avatar' => filter_var($this->input('remove_avatar'), FILTER_VALIDATE_BOOLEAN),
            ]);
        }
    }
}
