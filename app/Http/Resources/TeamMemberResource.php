<?php

namespace App\Http\Resources;

use App\Models\TeamMember;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TeamMember */
class TeamMemberResource extends JsonResource
{
    public static $wrap = null;

    /**
     * What the website needs.
     *
     * @return array<string, mixed>
     */
    public static function card(TeamMember $member): array
    {
        return [
            'slug' => $member->slug,
            'name' => $member->name,
            'initials' => $member->initials(),
            'role' => $member->role,
            'headline' => $member->headline,
            'bio' => $member->bio ?? [],
            'quote' => $member->quote,
            'focusAreas' => $member->focus_areas ?? [],
            'photoUrl' => $member->photoSrc(),
            'hasProfile' => $member->hasProfile(),
        ];
    }

    /**
     * What the admin form needs (text areas hold the joined lists).
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'section' => $this->section->value,
            'sectionLabel' => $this->section->label(),
            'slug' => $this->slug,
            'name' => $this->name,
            'role' => $this->role ?? '',
            'headline' => $this->headline ?? '',
            'bio' => implode("\n\n", $this->bio ?? []),
            'quote' => $this->quote ?? '',
            'focusAreas' => implode("\n", $this->focus_areas ?? []),
            'photoUrl' => $this->photoSrc(),
            'hasUploadedPhoto' => $this->photo_path !== null || $this->photo_url !== null,
            'sortOrder' => $this->sort_order,
            'isPublished' => $this->is_published,
            'initials' => $this->initials(),
        ];
    }
}
