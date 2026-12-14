<?php

namespace App\Http\Requests\Admin;

use App\Models\Announcement;
use App\Services\AnnouncementService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Used to create an announcement and to edit one. */
class StoreAnnouncementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(AnnouncementService $announcements): array
    {
        $announcement = $this->route('announcement');
        $campaigns = array_column(
            $announcements->campaignOptions($announcement instanceof Announcement ? $announcement : null),
            'id',
        );

        return [
            'title' => ['required', 'string', 'max:150'],
            'deceasedName' => ['required', 'string', 'max:150'],
            'dateOfDeath' => ['nullable', 'date', 'before_or_equal:today'],
            'description' => ['required', 'string', 'max:5000'],
            'campaignId' => ['nullable', Rule::in($campaigns)],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.Announcement::PHOTO_MAX_KB],
            'removePhoto' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'dateOfDeath.before_or_equal' => 'The date of death cannot be in the future.',
            'photo.image' => 'The photo must be a JPG, PNG or WEBP image.',
            'photo.mimes' => 'The photo must be a JPG, PNG or WEBP image.',
            'photo.max' => 'The photo must be 5 MB or smaller.',
            'photo.uploaded' => 'The photo could not be uploaded. Please try a smaller image.',
        ];
    }
}
