<?php

namespace App\Http\Requests\Member;

use App\Concerns\ImageUploadRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateMemberAvatarRequest extends FormRequest
{
    use ImageUploadRules;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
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

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $removing = filter_var($this->input('remove_avatar'), FILTER_VALIDATE_BOOLEAN);
            $uploading = $this->file('avatar') !== null;

            if (! $removing && ! $uploading) {
                $validator->errors()->add(
                    'avatar',
                    'Choose a profile photo to upload, or remove the current photo.',
                );
            }
        });
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('remove_avatar')) {
            $this->merge([
                'remove_avatar' => filter_var($this->input('remove_avatar'), FILTER_VALIDATE_BOOLEAN),
            ]);
        }
    }
}
