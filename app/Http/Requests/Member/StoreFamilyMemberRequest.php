<?php

namespace App\Http\Requests\Member;

use App\Enums\FamilyRelationshipEnum;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFamilyMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->canEditMembershipInfo() ?? false;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'relationship' => ['required', Rule::enum(FamilyRelationshipEnum::class)],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('name'))) {
            $this->merge(['name' => trim($this->input('name'))]);
        }
    }

    public function relationship(): FamilyRelationshipEnum
    {
        return FamilyRelationshipEnum::from($this->validated('relationship'));
    }
}
