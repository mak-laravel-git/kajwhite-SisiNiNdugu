<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MarkMemberEligibleRequest;
use App\Http\Requests\Admin\RemoveMemberRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use App\Services\MembershipEligibilityService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MembershipEligibilityController extends Controller
{
    public function __construct(private MembershipEligibilityService $eligibility) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $filter = (string) $request->query('filter', MembershipEligibilityService::FILTER_PROBATIONARY);

        $paginator = $this->eligibility->dueForReview($search, $filter);
        $page = MemberProfileResource::page($paginator);

        $page['items'] = collect($paginator->items())
            ->map(fn (MemberProfile $profile): array => [
                ...MemberProfileResource::make($profile)->resolve(),
                ...$this->eligibility->reviewAttributes($profile),
            ])
            ->values()
            ->all();

        return Inertia::render('admin/membership-eligibility', [
            ...$page,
            'filters' => [
                'search' => $search,
                'filter' => in_array($filter, [
                    MembershipEligibilityService::FILTER_PROBATIONARY,
                    MembershipEligibilityService::FILTER_REMOVED,
                ], true) ? $filter : MembershipEligibilityService::FILTER_PROBATIONARY,
            ],
        ]);
    }

    public function markEligible(MarkMemberEligibleRequest $request, MemberProfile $profile): RedirectResponse
    {
        $confirmed = $request->boolean('contributionsConfirmed');

        if (! $this->eligibility->markEligible(
            $profile,
            $request->user(),
            $confirmed,
            $request->validated('notes'),
        )) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This member can no longer be marked eligible from their current status.',
            ]);

            return back();
        }

        $profile->refresh()->load('user');

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$profile->user->name} is now eligible for bereavement support.",
        ]);

        return redirect()->route('admin.membership-eligibility');
    }

    public function remove(RemoveMemberRequest $request, MemberProfile $profile): RedirectResponse
    {
        if (! $this->eligibility->remove($profile, $request->user(), $request->validated('reason'))) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This member cannot be removed from their current status.',
            ]);

            return back();
        }

        $profile->refresh()->load('user');

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => "{$profile->user->name} was removed. They may reapply after the waiting period.",
        ]);

        return redirect()->route('admin.membership-eligibility', ['filter' => 'removed']);
    }
}
