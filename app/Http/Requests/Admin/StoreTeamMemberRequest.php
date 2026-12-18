<?php

namespace App\Http\Requests\Admin;

use App\Enums\TeamSectionEnum;
use App\Models\TeamMember;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Used to add a team member and to edit one. */
class StoreTeamMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'section' => ['required', Rule::enum(TeamSectionEnum::class)],
            'name' => ['required', 'string', 'max:150'],
            'role' => ['nullable', 'string', 'max:150'],
            'headline' => ['nullable', 'string', 'max:200'],
            'bio' => ['nullable', 'string', 'max:10000'],
            'quote' => ['nullable', 'string', 'max:500'],
            'focusAreas' => ['nullable', 'string', 'max:1000'],
            'sortOrder' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'isPublished' => ['nullable', 'boolean'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.TeamMember::PHOTO_MAX_KB],
            'removePhoto' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'photo.image' => 'The photo must be a JPG, PNG or WEBP image.',
            'photo.mimes' => 'The photo must be a JPG, PNG or WEBP image.',
            'photo.max' => 'The photo must be 5 MB or smaller.',
            'photo.uploaded' => 'The photo could not be uploaded. Please try a smaller image.',
        ];
    }
}
