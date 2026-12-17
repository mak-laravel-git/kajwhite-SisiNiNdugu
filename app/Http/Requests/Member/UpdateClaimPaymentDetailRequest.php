<?php

namespace App\Http\Requests\Member;

use App\Concerns\ClaimPaymentDetailRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Shared by the claimant and admin edit forms; routes decide who may call it.
 */
class UpdateClaimPaymentDetailRequest extends FormRequest
{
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
        return $this->paymentDetailRules(['required'], ['required']);
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->paymentDetailMessages();
    }
}
