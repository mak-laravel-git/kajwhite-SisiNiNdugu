<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateOrganizationSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255'],
            'phones' => ['required', 'array', 'max:2'],
            'phones.0' => ['required', 'string', 'max:30', 'regex:/^[0-9+()\\-\\s]+$/'],
            'phones.1' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+()\\-\\s]+$/'],
        ];
    }
}
