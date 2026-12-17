<?php

namespace App\Http\Requests\Admin;

use App\Enums\ClaimRelationshipEnum;
use App\Http\Requests\Member\StoreClaimRequest as MemberStoreClaimRequest;
use Illuminate\Validation\Rule;

/**
 * Admin-filed claim on a member's behalf: any covered relationship (including
 * the member themselves); evidence and Zelle details are optional.
 */
class StoreClaimRequest extends MemberStoreClaimRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'memberId' => ['required', 'integer', Rule::exists('member_profiles', 'id')->whereNotNull('membership_number')],
            ...$this->documentRules(required: false),
            // Optional here, but a half-filled set is rejected.
            ...$this->paymentDetailRules(
                ['nullable', 'required_with:zelleHolderName,zelleContact,zelleBankName,zelleRelationship,zelleNote,zelleQr'],
                ['nullable'],
            ),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            ...parent::messages(),
            'memberId.required' => 'Choose the member this claim is for.',
            'memberId.exists' => 'Choose a registered member.',
        ];
    }

    /**
     * @return list<ClaimRelationshipEnum>
     */
    protected function allowedRelationships(): array
    {
        return ClaimRelationshipEnum::cases();
    }
}
