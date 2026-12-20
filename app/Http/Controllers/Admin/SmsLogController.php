<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\SmsLogResource;
use App\Models\SmsLog;
use App\Services\SettingsService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SmsLogController extends Controller
{
    public function __construct(private SettingsService $settings) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $event = (string) $request->query('event', 'all');

        $paginator = SmsLog::query()
            ->with('user:id,name')
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->where('to', 'like', "%{$search}%")
                    ->orWhere('body', 'like', "%{$search}%")
                    ->orWhereHas('user', fn (Builder $user) => $user->where('name', 'like', "%{$search}%"));
            }))
            ->when(in_array($status, SmsLog::STATUSES, true), fn (Builder $query) => $query->where('status', $status))
            ->when(array_key_exists($event, (array) config('sms.events')), fn (Builder $query) => $query->where('event', $event))
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('admin/sms-logs/index', [
            'items' => SmsLogResource::collection($paginator->items())->resolve(),
            'pagination' => SmsLogResource::pagination($paginator),
            'filters' => ['search' => $search, 'status' => $status, 'event' => $event],
            'events' => array_keys((array) config('sms.events')),
            'driver' => $this->settings->smsEffective()['driver'],
        ]);
    }
}
