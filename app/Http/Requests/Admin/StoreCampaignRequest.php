<?php

namespace App\Http\Requests\Admin;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignVisibilityEnum;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCampaignRequest extends FormRequest
{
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
            'claimId' => ['required', 'integer', Rule::exists('claims', 'id')],
            'title' => ['required', 'string', 'max:255'],
            'publicDescription' => ['required', 'string', 'max:5000'],
            'privateNotes' => ['nullable', 'string', 'max:5000'],
            'goalAmountCents' => ['required', 'integer', 'min:100', 'max:100000000'],
            'announcementAt' => ['required', 'date'],
            'collectionMethod' => ['required', 'string', Rule::enum(CampaignCollectionMethodEnum::class)],
            'authorizedDestination' => ['nullable', 'string', 'max:2000'],
            'visibility' => ['required', 'string', Rule::enum(CampaignVisibilityEnum::class)],
            'publish' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'goalAmountCents.required' => 'Enter the campaign goal.',
            'goalAmountCents.min' => 'The goal must be at least $1.',
            'goalAmountCents.max' => 'The goal cannot be more than $1,000,000.',
        ];
    }

    protected function prepareForValidation(): void
    {
        foreach (['title', 'publicDescription', 'privateNotes', 'authorizedDestination'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => trim($this->input($field))]);
            }
        }
    }
}
