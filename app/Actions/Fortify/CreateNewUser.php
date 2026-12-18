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

    public const DUPLICATE_EMAIL_MESSAGE = 'An account with this email already exists. Please sign in, or use "Forgot password" if you cannot remember your password.';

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
        ], [
            'email.unique' => self::DUPLICATE_EMAIL_MESSAGE,
        ])->validate();

        return $this->registration->register($input);
    }
}
