<?php

namespace App\Http\Controllers;

use App\Enums\TeamSectionEnum;
use App\Http\Resources\TeamMemberResource;
use App\Models\TeamMember;
use App\Services\TeamMemberService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PublicTeamController extends Controller
{
    public function __construct(private TeamMemberService $team) {}

    public function about(): Response
    {
        return Inertia::render('public/about', [
            'founders' => $this->cards(TeamSectionEnum::FOUNDER),
            'communitySupport' => $this->cards(TeamSectionEnum::COMMUNITY_SUPPORT),
        ]);
    }

    public function show(TeamMember $member): Response
    {
        abort_unless($member->is_published && $member->hasProfile(), 404);

        return Inertia::render('public/founders/show', [
            'member' => TeamMemberResource::card($member),
            'others' => $this->cards($member->section)
                ->filter(fn (array $card): bool => $card['slug'] !== $member->slug && $card['hasProfile'])
                ->values(),
        ]);
    }

    public function photo(TeamMember $member): StreamedResponse
    {
        $disk = Storage::disk(TeamMember::DISK);

        abort_if(
            ! $member->is_published || $member->photo_path === null || ! $disk->exists($member->photo_path),
            404,
        );

        return $disk->response($member->photo_path, headers: ['Cache-Control' => 'public, max-age=300']);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    private function cards(TeamSectionEnum $section): Collection
    {
        return $this->team->published($section)
            ->map(fn (TeamMember $m): array => TeamMemberResource::card($m))
            ->values();
    }
}
