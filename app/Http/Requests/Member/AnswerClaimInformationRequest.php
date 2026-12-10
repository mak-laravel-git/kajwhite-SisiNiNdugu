<?php

namespace App\Http\Requests\Member;

use App\Concerns\ClaimDocumentRules;
use Illuminate\Foundation\Http\FormRequest;

class AnswerClaimInformationRequest extends FormRequest
{
    use ClaimDocumentRules;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'note' => ['required', 'string', 'max:2000'],
            ...$this->documentRules(required: false),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'note.required' => 'Write a short reply for the reviewer.',
            ...$this->documentMessages(),
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('note'))) {
            $this->merge(['note' => trim($this->input('note'))]);
        }
    }
}
