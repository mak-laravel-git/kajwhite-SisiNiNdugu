<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MemberStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    private const PAGE_SIZE = 12;

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $state = (string) $request->query('state', 'all');
        $reviewStatuses = [MemberStatusEnum::PENDING_APPROVAL->value, MemberStatusEnum::REJECTED->value];

        $members = MemberProfile::query()
            ->with(['user', 'nextOfKin', 'familyMembers'])
            ->when(
                MemberStatusEnum::tryFrom($status) !== null,
                fn ($query) => $query->where('status', $status),
                fn ($query) => $query->whereNotIn('status', $reviewStatuses),
            )
            ->when($state !== 'all' && $state !== '', fn ($query) => $query->where('state', $state))
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($query) use ($search): void {
                    $query->where('phone', 'like', "%{$search}%")
                        ->orWhere('membership_number', $search)
                        ->orWhereHas('user', function ($query) use ($search): void {
                            $query->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        });
                });
            })
            ->orderByRaw('membership_number is null')
            ->orderBy('membership_number')
            ->orderBy('id')
            ->paginate(self::PAGE_SIZE)
            ->withQueryString();

        return Inertia::render('admin/members/index', [
            ...MemberProfileResource::page($members),
            'filters' => ['search' => $search, 'status' => $status, 'state' => $state],
            'states' => MemberProfile::query()->distinct()->orderBy('state')->pluck('state'),
        ]);
    }

    public function show(MemberProfile $member): Response
    {
        $member->load(['user', 'nextOfKin', 'familyMembers']);

        return Inertia::render('admin/members/show', [
            'member' => MemberProfileResource::make($member)->resolve(),
        ]);
    }
}
