<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Note that goes with an approve / reject / request-info decision. Rejecting
 * and asking for information need a reason the member can act on.
 */
class ReviewClaimRequest extends FormRequest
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
            'notes' => [$this->routeIs('admin.claims.approve') ? 'nullable' : 'required', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'notes.required' => $this->routeIs('admin.claims.reject')
                ? 'Give the member a reason for rejecting this claim.'
                : 'Tell the member what information or documents are needed.',
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('notes'))) {
            $this->merge(['notes' => trim($this->input('notes'))]);
        }
    }
}
