<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\FamilyMemberStatusRequest;
use App\Models\AdminActivity;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use App\Services\FamilyMemberService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class FamilyMemberController extends Controller
{
    public function __construct(private FamilyMemberService $family) {}

    public function deactivate(FamilyMemberStatusRequest $request, MemberProfile $member, FamilyMember $familyMember): RedirectResponse
    {
        $this->family->deactivate($this->owned($member, $familyMember), $request->user(), $request->validated('reason'));

        return $this->saved($request, $member, 'Marked a family member inactive', 'Family member marked inactive.');
    }

    public function reactivate(FamilyMemberStatusRequest $request, MemberProfile $member, FamilyMember $familyMember): RedirectResponse
    {
        $this->family->reactivate($this->owned($member, $familyMember), $request->user(), $request->validated('reason'));

        return $this->saved($request, $member, 'Reactivated a family member', 'Family member reactivated.');
    }

    private function owned(MemberProfile $member, FamilyMember $familyMember): FamilyMember
    {
        abort_unless($familyMember->member_profile_id === $member->id, 404);

        return $familyMember;
    }

    private function saved(FamilyMemberStatusRequest $request, MemberProfile $member, string $action, string $message): RedirectResponse
    {
        AdminActivity::create([
            'admin_id' => $request->user()->id,
            'action' => $action,
            'target' => $member->user->name,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return back();
    }
}
