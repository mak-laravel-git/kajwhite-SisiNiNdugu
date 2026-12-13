<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\StoreFamilyMemberRequest;
use App\Http\Requests\Member\UpdateFamilyMemberRequest;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use App\Services\FamilyMemberService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FamilyController extends Controller
{
    public function __construct(private FamilyMemberService $family) {}

    public function index(Request $request): Response
    {
        return Inertia::render('member/family', [
            'family' => $this->family->forProfile($request->user()->memberProfile),
        ]);
    }

    public function store(StoreFamilyMemberRequest $request): RedirectResponse
    {
        $this->family->add($this->profile($request), $request->relationship(), $request->validated('name'));

        return $this->saved('Family member added.');
    }

    public function update(UpdateFamilyMemberRequest $request, FamilyMember $familyMember): RedirectResponse
    {
        $this->family->update($this->owned($request, $familyMember), $request->relationship(), $request->validated('name'));

        return $this->saved('Family member updated.');
    }

    public function destroy(Request $request, FamilyMember $familyMember): RedirectResponse
    {
        abort_unless($request->user()?->canEditMembershipInfo() ?? false, 403);

        $this->family->remove($this->owned($request, $familyMember));

        return $this->saved('Family member removed.');
    }

    private function profile(Request $request): MemberProfile
    {
        return $request->user()->memberProfile ?? abort(404);
    }

    /**
     * A member may only touch their own family rows; anything else is a 404
     * so other members' ids are not revealed.
     */
    private function owned(Request $request, FamilyMember $familyMember): FamilyMember
    {
        abort_unless($familyMember->member_profile_id === $this->profile($request)->id, 404);

        return $familyMember;
    }

    private function saved(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return back();
    }
}
