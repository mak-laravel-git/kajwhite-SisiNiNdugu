<?php

namespace App\Http\Controllers;

use App\Enums\PortalEnum;
use App\Http\Resources\NotificationResource;
use App\Notifications\PortalNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The signed-in user's own notifications, in the admin and member portals.
 */
class NotificationController extends Controller
{
    private const PER_PAGE = 15;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $status = (string) $request->query('status', 'all');
        $category = (string) $request->query('category', 'all');

        $status = in_array($status, ['unread', 'read'], true) ? $status : 'all';
        $category = in_array($category, PortalNotification::CATEGORIES, true) ? $category : 'all';

        $notifications = $user->notifications()
            ->when($status === 'unread', fn ($query) => $query->whereNull('read_at'))
            ->when($status === 'read', fn ($query) => $query->whereNotNull('read_at'))
            ->when($category !== 'all', fn ($query) => $query->where('data->category', $category))
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        $component = $user->portal() === PortalEnum::ADMIN ? 'admin/notifications' : 'member/notifications';

        return Inertia::render($component, [
            'notifications' => collect($notifications->items())
                ->map(fn (DatabaseNotification $notification): array => NotificationResource::make($notification)->resolve())
                ->all(),
            'pagination' => [
                'currentPage' => $notifications->currentPage(),
                'lastPage' => $notifications->lastPage(),
                'total' => $notifications->total(),
                'perPage' => $notifications->perPage(),
            ],
            'filters' => ['status' => $status, 'category' => $category],
        ]);
    }

    /**
     * Mark one notification read; with `open`, go on to what it is about.
     */
    public function read(Request $request, string $notification): RedirectResponse
    {
        /** @var DatabaseNotification $record */
        $record = $request->user()->notifications()->findOrFail($notification);
        $record->markAsRead();

        $url = $record->data['url'] ?? null;

        return $request->boolean('open') && $url !== null
            ? redirect()->to($url)
            : back();
    }

    public function readAll(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return back();
    }
}
