<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateMembershipFeeRequest extends FormRequest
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
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:1000'],
            'note' => ['nullable', 'string', 'max:500'],
            'current_password' => ['required', 'current_password'],
        ];
    }

    public function amountCents(): int
    {
        return (int) round((float) $this->validated('amount') * 100);
    }
}
