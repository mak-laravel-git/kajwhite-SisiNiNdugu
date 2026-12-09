<?php

namespace App\Actions\Fortify;

use App\Concerns\MemberRegistrationRules;
use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use App\Services\MemberRegistrationService;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use MemberRegistrationRules, PasswordValidationRules, ProfileValidationRules;

    public function __construct(private MemberRegistrationService $registration) {}

    /**
     * Validate the membership application and create the applicant.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            ...$this->memberRegistrationRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        return $this->registration->register($input);
    }
}
