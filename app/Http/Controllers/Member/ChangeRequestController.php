<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\StoreMembershipChangeRequest;
use App\Http\Resources\MembershipChangeRequestResource;
use App\Services\FamilyMemberService;
use App\Services\MemberProfileService;
use App\Services\MembershipChangeRequestDirectoryService;
use App\Services\MembershipChangeRequestService;
use App\Services\NextOfKinService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChangeRequestController extends Controller
{
    public function __construct(
        private MembershipChangeRequestService $changeRequests,
        private MembershipChangeRequestDirectoryService $directory,
        private MemberProfileService $profiles,
        private NextOfKinService $nextOfKin,
        private FamilyMemberService $family,
    ) {}

    public function index(Request $request): Response
    {
        $profile = $request->user()->memberProfile ?? abort(404);

        return Inertia::render('member/change-requests/index', [
            'requests' => collect($this->directory->forProfile($profile))
                ->map(fn ($item): array => (new MembershipChangeRequestResource($item))->resolve())
                ->values()
                ->all(),
            'pendingRequestId' => $this->directory->pendingForProfile($profile)?->id,
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $profile = $user->memberProfile ?? abort(404);

        if ($user->canEditMembershipInfo()) {
            return redirect()->to(route('member.profile', absolute: false));
        }

        $pending = $this->directory->pendingForProfile($profile);

        if ($pending !== null) {
            Inertia::flash('toast', [
                'type' => 'info',
                'message' => 'You already have a pending change request.',
            ]);

            return redirect()->to(route('member.change-requests.index', absolute: false));
        }

        return Inertia::render('member/change-requests/create', [
            'current' => [
                'profile' => $this->profiles->forUser($user),
                'nextOfKin' => $this->nextOfKin->forProfile($profile),
                'family' => $this->family->forProfile($profile),
            ],
        ]);
    }

    public function store(StoreMembershipChangeRequest $request): RedirectResponse
    {
        $profile = $request->user()->memberProfile ?? abort(404);
        $payload = $request->payload();

        $this->changeRequests->submit(
            $profile,
            $request->user(),
            $payload['message'],
            $payload['proposed'],
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Your change request was submitted for administrator review.',
        ]);

        return redirect()->to(route('member.change-requests.index', absolute: false));
    }
}
