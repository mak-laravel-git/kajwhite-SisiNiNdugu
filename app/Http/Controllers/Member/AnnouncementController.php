<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Resources\AnnouncementResource;
use App\Models\Announcement;
use App\Services\AnnouncementService;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function __construct(private AnnouncementService $announcements) {}

    public function index(): Response
    {
        $paginator = $this->announcements->paginateMember();

        return Inertia::render('member/announcements/index', [
            'announcements' => collect($paginator->items())
                ->map(fn (Announcement $item): array => AnnouncementResource::published($item, forMember: true))
                ->all(),
            'pagination' => AnnouncementResource::pagination($paginator),
        ]);
    }

    public function show(Announcement $announcement): Response
    {
        abort_unless($announcement->isPublished(), 404);

        return Inertia::render('member/announcements/show', [
            'announcement' => AnnouncementResource::published($announcement, forMember: true),
        ]);
    }
}
