<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class RestoreMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'paidAt' => ['required', 'date', 'before_or_equal:today'],
            'reference' => ['required', 'string', 'max:255'],
            'proof' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg', 'max:5120'],
        ];
    }
}
