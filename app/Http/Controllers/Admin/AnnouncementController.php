<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAnnouncementRequest;
use App\Http\Resources\AnnouncementResource;
use App\Models\Announcement;
use App\Services\AnnouncementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function __construct(private AnnouncementService $announcements) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $paginator = $this->announcements->paginateAdmin($search, $status);

        return Inertia::render('admin/announcements/index', [
            'items' => AnnouncementResource::collection($paginator->items())->resolve(),
            'pagination' => AnnouncementResource::pagination($paginator),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/announcements/create', [
            'campaigns' => $this->announcements->campaignOptions(),
        ]);
    }

    public function store(StoreAnnouncementRequest $request): RedirectResponse
    {
        $announcement = $this->announcements->create(
            $request->validated(),
            $request->user(),
            $request->file('photo'),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Draft saved. Publish it when you are ready.']);

        return redirect()->route('admin.announcements.edit', $announcement);
    }

    public function edit(Announcement $announcement): Response
    {
        return Inertia::render('admin/announcements/edit', [
            'announcement' => AnnouncementResource::make($announcement)->resolve(),
            'campaigns' => $this->announcements->campaignOptions($announcement),
        ]);
    }

    public function update(StoreAnnouncementRequest $request, Announcement $announcement): RedirectResponse
    {
        $this->announcements->update(
            $announcement,
            $request->validated(),
            $request->user(),
            $request->file('photo'),
            $request->boolean('removePhoto'),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Announcement updated.']);

        return redirect()->route('admin.announcements.edit', $announcement);
    }

    /** The public detail page, shown to an admin before publishing. */
    public function preview(Announcement $announcement): Response
    {
        return Inertia::render('public/announcements/show', [
            'announcement' => AnnouncementResource::published($announcement),
            'preview' => true,
        ]);
    }

    public function publish(Request $request, Announcement $announcement): RedirectResponse
    {
        return $this->done(
            $this->announcements->publish($announcement, $request->user()),
            'Announcement published.',
            $announcement,
        );
    }

    public function unpublish(Request $request, Announcement $announcement): RedirectResponse
    {
        return $this->done(
            $this->announcements->unpublish($announcement, $request->user()),
            'Announcement moved to draft.',
            $announcement,
        );
    }

    public function archive(Request $request, Announcement $announcement): RedirectResponse
    {
        return $this->done(
            $this->announcements->archive($announcement, $request->user()),
            'Announcement archived.',
            $announcement,
        );
    }

    private function done(bool $changed, string $message, Announcement $announcement): RedirectResponse
    {
        Inertia::flash('toast', $changed
            ? ['type' => 'success', 'message' => $message]
            : ['type' => 'error', 'message' => 'That is not possible from its current status.']);

        return redirect()->route('admin.announcements.edit', $announcement);
    }
}
