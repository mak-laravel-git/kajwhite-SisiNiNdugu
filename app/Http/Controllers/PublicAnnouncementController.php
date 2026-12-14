<?php

namespace App\Http\Controllers;

use App\Enums\PortalEnum;
use App\Http\Resources\AnnouncementResource;
use App\Models\Announcement;
use App\Services\AnnouncementService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PublicAnnouncementController extends Controller
{
    public function __construct(private AnnouncementService $announcements) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $paginator = $this->announcements->paginatePublic($search);

        return Inertia::render('public/announcements/index', [
            'announcements' => collect($paginator->items())
                ->map(fn (Announcement $item): array => AnnouncementResource::published($item))
                ->all(),
            'pagination' => AnnouncementResource::pagination($paginator),
            'filters' => ['search' => $search],
        ]);
    }

    public function show(Announcement $announcement): Response
    {
        abort_unless($announcement->isPublished(), 404);

        return Inertia::render('public/announcements/show', [
            'announcement' => AnnouncementResource::published($announcement),
            'preview' => false,
        ]);
    }

    public function photo(Request $request, Announcement $announcement): StreamedResponse
    {
        abort_unless(
            $announcement->isPublished() || $request->user()?->portal() === PortalEnum::ADMIN,
            404,
        );

        $disk = Storage::disk(Announcement::DISK);

        abort_if($announcement->photo_path === null || ! $disk->exists($announcement->photo_path), 404);

        return $disk->response($announcement->photo_path, headers: ['Cache-Control' => 'private, max-age=300']);
    }
}
