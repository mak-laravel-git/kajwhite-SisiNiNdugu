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
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'removeLogo' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'logo.image' => 'The logo must be a PNG, JPG or WEBP image.',
            'logo.mimes' => 'The logo must be a PNG, JPG or WEBP image.',
            'logo.max' => 'The logo must be 2 MB or smaller.',
            'logo.uploaded' => 'The logo could not be uploaded. Please try a smaller image.',
        ];
    }
}
