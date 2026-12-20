<?php

namespace App\Http\Requests\Member;

use App\Concerns\ClaimDocumentRules;
use App\Concerns\ClaimPaymentDetailRules;
use App\Enums\ClaimRelationshipEnum;
use App\Rules\PhoneNumber;
use App\Support\PhoneNumber as PhoneNumberFormat;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClaimRequest extends FormRequest
{
    use ClaimDocumentRules;
    use ClaimPaymentDetailRules;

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
            'deceasedName' => ['required', 'string', 'max:255'],
            'relationship' => ['required', 'string', Rule::enum(ClaimRelationshipEnum::class)->only($this->allowedRelationships())],
            'dateOfDeath' => ['required', 'date', 'before_or_equal:today'],
            'description' => ['required', 'string', 'max:5000'],
            'nextOfKinName' => ['required', 'string', 'max:255'],
            'nextOfKinContact' => ['required', 'string', 'max:30', new PhoneNumber],
            ...$this->documentRules(required: true),
            ...$this->paymentDetailRules(['required'], ['required']),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'dateOfDeath.before_or_equal' => 'The date of death cannot be in the future.',
            'relationship.enum' => 'Choose a covered relationship: spouse, child, brother, sister, mother or father.',
            ...$this->documentMessages(),
            ...$this->paymentDetailMessages(),
        ];
    }

    /**
     * @return list<ClaimRelationshipEnum>
     */
    protected function allowedRelationships(): array
    {
        return ClaimRelationshipEnum::forMembers();
    }

    protected function prepareForValidation(): void
    {
        foreach (['deceasedName', 'description', 'nextOfKinName', 'nextOfKinContact', 'zelleHolderName', 'zelleContact', 'zelleBankName', 'zelleRelationship', 'zelleNote'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => trim($this->input($field))]);
            }
        }

        if (is_string($this->input('nextOfKinContact'))) {
            $this->merge(['nextOfKinContact' => PhoneNumberFormat::normalize($this->input('nextOfKinContact')) ?? $this->input('nextOfKinContact')]);
        }
    }
}
