<?php

namespace App\Http\Requests\Admin;

use App\Enums\FeeSettlementEnum;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFundDistributionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'campaignId' => ['required', 'integer', 'exists:campaigns,id'],
            'recipientName' => ['required', 'string', 'max:255'],
            'recipientRelationship' => ['nullable', 'string', 'max:255'],
            'feeSettlement' => ['required', Rule::enum(FeeSettlementEnum::class)],
            'paymentReference' => ['nullable', 'string', 'max:255'],
            'distributionDate' => ['nullable', 'date', 'before_or_equal:today'],
            'adminNotes' => ['nullable', 'string', 'max:5000'],
            'recipientVisible' => ['sometimes', 'boolean'],
        ];
    }
}
