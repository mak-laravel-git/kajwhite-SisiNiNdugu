<?php

namespace App\Http\Requests\Member;

use App\Models\NextOfKin;
use App\Rules\PhoneNumber;
use App\Support\PhoneNumber as PhoneNumberFormat;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNextOfKinRequest extends FormRequest
{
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
            'name' => ['required', 'string', 'max:255'],
            'relationship' => ['required', 'string', Rule::in(NextOfKin::RELATIONSHIPS)],
            'contactNumber' => ['required', 'string', 'max:30', new PhoneNumber],
        ];
    }

    protected function prepareForValidation(): void
    {
        foreach (['name', 'contactNumber'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => trim($this->input($field))]);
            }
        }

        if (is_string($this->input('contactNumber'))) {
            $this->merge(['contactNumber' => PhoneNumberFormat::normalize($this->input('contactNumber')) ?? $this->input('contactNumber')]);
        }
    }
}
