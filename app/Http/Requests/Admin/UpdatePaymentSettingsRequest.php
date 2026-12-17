<?php

namespace App\Http\Requests\Admin;

use App\Concerns\ClaimPaymentDetailRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdatePaymentSettingsRequest extends FormRequest
{
    use ClaimPaymentDetailRules;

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
            'recipient_name' => ['nullable', 'string', 'max:100'],
            'handle' => ['nullable', 'string', 'max:100'],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'instructions' => ['nullable', 'string', 'max:1000'],
            'qr' => ['nullable', 'file', 'mimes:'.implode(',', self::ZELLE_QR_MIMES), 'max:'.self::ZELLE_QR_MAX_KB],
            'remove_qr' => ['nullable', 'boolean'],
            'current_password' => ['required', 'current_password'],
        ];
    }
}
