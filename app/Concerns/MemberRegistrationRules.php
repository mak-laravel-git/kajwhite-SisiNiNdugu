<?php

namespace App\Concerns;

use App\Models\NextOfKin;
use App\Rules\PhoneNumber;
use App\Support\DmvStates;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

trait MemberRegistrationRules
{
    /**
     * Validation rules for the membership application fields collected on
     * the multi-step registration form (everything except name, email and
     * password).
     *
     * @return array<string, array<int, ValidationRule|string>>
     */
    protected function memberRegistrationRules(): array
    {
        $optionalName = ['nullable', 'string', 'max:255'];

        return [
            'phone' => ['required', 'string', 'max:30', new PhoneNumber],
            'country' => ['required', 'string', 'in:USA'],
            'state' => ['required', 'string', Rule::in(DmvStates::values())],
            'city' => ['required', 'string', 'max:100'],
            'next_of_kin' => ['required', 'array'],
            'next_of_kin.name' => ['required', 'string', 'max:255'],
            'next_of_kin.relationship' => ['required', 'string', Rule::in(NextOfKin::RELATIONSHIPS)],
            'next_of_kin.phone' => ['required', 'string', 'max:30', new PhoneNumber],
            'spouse' => $optionalName,
            'father' => $optionalName,
            'mother' => $optionalName,
            'children' => ['nullable', 'array', 'max:30'],
            'children.*' => $optionalName,
            'brothers' => ['nullable', 'array', 'max:30'],
            'brothers.*' => $optionalName,
            'sisters' => ['nullable', 'array', 'max:30'],
            'sisters.*' => $optionalName,
            'accept_privacy' => ['accepted'],
            'accept_terms' => ['accepted'],
        ];
    }
}
