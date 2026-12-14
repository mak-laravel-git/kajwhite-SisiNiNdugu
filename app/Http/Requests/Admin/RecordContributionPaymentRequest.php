<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class RecordContributionPaymentRequest extends FormRequest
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
            'note' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'proof.mimes' => 'Upload a PDF or JPEG confirmation from Zelle.',
            'proof.max' => 'The proof file must be 5 MB or smaller.',
        ];
    }
}
