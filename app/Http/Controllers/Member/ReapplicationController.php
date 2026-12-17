<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\StoreReapplicationRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use App\Services\MembershipReapplicationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReapplicationController extends Controller
{
    public function __construct(private MembershipReapplicationService $reapplications) {}

    public function create(Request $request): Response|RedirectResponse
    {
        $profile = $request->user()->memberProfile;

        $blocked = $this->blockedReason($profile);

        if ($blocked !== null) {
            Inertia::flash('toast', ['type' => 'info', 'message' => $blocked]);

            return redirect()->route('member.membership');
        }

        return Inertia::render('member/reapply', [
            'application' => MemberProfileResource::make(
                $profile->load(['user', 'nextOfKin', 'familyMembers']),
            )->resolve(),
            'feeAlreadyPaid' => $this->reapplications->hasPaidCurrentFee($profile),
        ]);
    }

    public function store(StoreReapplicationRequest $request): RedirectResponse
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 403);

        $this->reapplications->reapply($profile, $request->validated());
        $paid = $this->reapplications->hasPaidCurrentFee($profile);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $paid
                ? 'Your reapplication was submitted and is waiting for review.'
                : 'Your reapplication was submitted. Pay the membership fee so it can be reviewed.',
        ]);

        return redirect()->route('member.joining-fee');
    }

    private function blockedReason(?MemberProfile $profile): ?string
    {
        return $profile === null
            ? 'Only a removed member can reapply.'
            : $this->reapplications->blockedReason($profile);
    }
}
