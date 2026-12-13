<?php

namespace App\Http\Requests\Member;

use Illuminate\Foundation\Http\FormRequest;

class VerifyMemberEmailChangeRequest extends FormRequest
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
            'code' => ['required', 'digits:6'],
        ];
    }
}
