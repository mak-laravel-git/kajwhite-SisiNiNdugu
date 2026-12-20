<?php

namespace App\Http\Requests\Admin;

use App\Rules\PhoneNumber;
use App\Services\SettingsService;
use App\Support\PhoneNumber as Phone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSmsSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $from = $this->input('from_number');

        if (is_string($from) && Phone::isValid($from)) {
            $this->merge(['from_number' => Phone::e164($from)]);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $live = $this->input('driver') === 'twilio';
        $hasToken = app(SettingsService::class)->smsEffective()['token'] !== '';

        return [
            'driver' => ['required', Rule::in(['log', 'twilio'])],
            'account_sid' => [Rule::requiredIf($live), 'nullable', 'regex:/^AC[a-f0-9]{32}$/i'],
            'auth_token' => [Rule::requiredIf($live && ! $hasToken), 'nullable', 'string', 'max:255'],
            'from_number' => [
                Rule::requiredIf($live && blank($this->input('messaging_service_sid'))),
                'nullable',
                new PhoneNumber,
            ],
            'messaging_service_sid' => ['nullable', 'regex:/^MG[a-f0-9]{32}$/i'],
            'events' => ['nullable', 'array'],
            'events.*' => ['boolean'],
            'current_password' => ['required', 'current_password'],
        ];
    }
}
