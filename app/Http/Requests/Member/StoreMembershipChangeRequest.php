<?php

namespace App\Http\Requests\Member;

use App\Enums\FamilyRelationshipEnum;
use App\Models\NextOfKin;
use App\Rules\PhoneNumber;
use App\Support\DmvStates;
use App\Support\PhoneNumber as PhoneNumberFormat;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMembershipChangeRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null
            && ! $user->canEditMembershipInfo()
            && $user->memberProfile !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'message' => ['required', 'string', 'max:2000'],
            'proposed' => ['required', 'array'],
            'proposed.profile' => ['sometimes', 'array'],
            'proposed.profile.name' => ['sometimes', 'required', 'string', 'max:255'],
            'proposed.profile.email' => [
                'sometimes',
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($this->user()?->id),
            ],
            'proposed.profile.phone' => ['sometimes', 'required', 'string', 'max:30', new PhoneNumber],
            'proposed.profile.country' => ['sometimes', 'required', 'string', 'in:USA'],
            'proposed.profile.state' => ['sometimes', 'required', 'string', Rule::in(DmvStates::values())],
            'proposed.profile.city' => ['sometimes', 'required', 'string', 'max:100'],
            'proposed.next_of_kin' => ['sometimes', 'array'],
            'proposed.next_of_kin.name' => ['required_with:proposed.next_of_kin', 'string', 'max:255'],
            'proposed.next_of_kin.relationship' => ['required_with:proposed.next_of_kin', 'string', Rule::in(NextOfKin::RELATIONSHIPS)],
            'proposed.next_of_kin.contactNumber' => ['required_with:proposed.next_of_kin', 'string', 'max:30', new PhoneNumber],
            'proposed.family' => ['sometimes', 'array'],
            'proposed.family.add' => ['sometimes', 'array'],
            'proposed.family.add.*.name' => ['required', 'string', 'max:255'],
            'proposed.family.add.*.relationship' => ['required', Rule::enum(FamilyRelationshipEnum::class)],
            'proposed.family.update' => ['sometimes', 'array'],
            'proposed.family.update.*.id' => ['required'],
            'proposed.family.update.*.name' => ['required', 'string', 'max:255'],
            'proposed.family.update.*.relationship' => ['required', Rule::enum(FamilyRelationshipEnum::class)],
            'proposed.family.remove' => ['prohibited'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('message'))) {
            $this->merge(['message' => trim($this->input('message'))]);
        }

        $proposed = $this->input('proposed');

        if (! is_array($proposed)) {
            return;
        }

        if (isset($proposed['profile']) && is_array($proposed['profile'])) {
            foreach (['name', 'email', 'phone', 'country', 'state', 'city'] as $field) {
                if (isset($proposed['profile'][$field]) && is_string($proposed['profile'][$field])) {
                    $proposed['profile'][$field] = trim($proposed['profile'][$field]);
                }
            }

            if (isset($proposed['profile']['phone']) && is_string($proposed['profile']['phone'])) {
                $proposed['profile']['phone'] = PhoneNumberFormat::normalize($proposed['profile']['phone']) ?? $proposed['profile']['phone'];
            }

            if ($proposed['profile'] === []) {
                unset($proposed['profile']);
            }
        }

        if (isset($proposed['next_of_kin']) && is_array($proposed['next_of_kin'])) {
            foreach (['name', 'contactNumber'] as $field) {
                if (isset($proposed['next_of_kin'][$field]) && is_string($proposed['next_of_kin'][$field])) {
                    $proposed['next_of_kin'][$field] = trim($proposed['next_of_kin'][$field]);
                }
            }

            if (isset($proposed['next_of_kin']['contactNumber']) && is_string($proposed['next_of_kin']['contactNumber'])) {
                $proposed['next_of_kin']['contactNumber'] = PhoneNumberFormat::normalize($proposed['next_of_kin']['contactNumber']) ?? $proposed['next_of_kin']['contactNumber'];
            }
        }

        if (isset($proposed['family']['add']) && is_array($proposed['family']['add'])) {
            $proposed['family']['add'] = array_map(function (mixed $row): mixed {
                if (is_array($row) && isset($row['name']) && is_string($row['name'])) {
                    $row['name'] = trim($row['name']);
                }

                return $row;
            }, $proposed['family']['add']);
        }

        if (isset($proposed['family']['update']) && is_array($proposed['family']['update'])) {
            $proposed['family']['update'] = array_map(function (mixed $row): mixed {
                if (is_array($row) && isset($row['name']) && is_string($row['name'])) {
                    $row['name'] = trim($row['name']);
                }

                return $row;
            }, $proposed['family']['update']);
        }

        $this->merge(['proposed' => $proposed]);
    }

    /**
     * @return array{message: string, proposed: array<string, mixed>}
     */
    public function payload(): array
    {
        /** @var array{message: string, proposed: array<string, mixed>} $validated */
        $validated = $this->validated();

        return $validated;
    }
}
