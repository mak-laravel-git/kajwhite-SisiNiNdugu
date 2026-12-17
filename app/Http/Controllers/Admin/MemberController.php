<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RemoveMemberRequest;
use App\Http\Requests\Admin\RestoreMemberRequest;
use App\Http\Requests\Admin\StoreMemberRequest;
use App\Http\Requests\Admin\UpdateMemberRequest;
use App\Http\Resources\ClaimResource;
use App\Http\Resources\JoiningFeeResource;
use App\Http\Resources\MemberProfileResource;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Services\CampaignContributionDirectoryService;
use App\Services\ClaimDirectoryService;
use App\Services\FamilyMemberService;
use App\Services\MemberDirectoryService;
use App\Services\MemberRegistrationService;
use App\Services\MembershipEligibilityService;
use App\Services\MembershipPeriodService;
use App\Services\MembershipRestoreService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    public function __construct(
        private MemberDirectoryService $directory,
        private MemberRegistrationService $registration,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $state = (string) $request->query('state', 'all');

        return Inertia::render('admin/members/index', [
            ...MemberProfileResource::page($this->directory->members($search, $status, $state)),
            'filters' => ['search' => $search, 'status' => $status, 'state' => $state],
            'states' => $this->directory->stateOptions(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/members/create');
    }

    public function store(StoreMemberRequest $request): RedirectResponse
    {
        $user = $this->registration->createByAdmin($request->validated(), $request->user());
        $profile = $user->memberProfile()->firstOrFail();
        $added = $request->boolean('existing_member')
            ? "added as existing member #{$profile->membership_number}"
            : 'created as a pending applicant';

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$user->name} was {$added}. An activation email was sent.",
        ]);

        return redirect()->route('admin.members.show', $profile);
    }

    public function edit(MemberProfile $member): Response
    {
        $member->load(['user', 'nextOfKin', 'familyMembers']);

        return Inertia::render('admin/members/edit', [
            'member' => MemberProfileResource::make($member)->resolve(),
        ]);
    }

    public function update(UpdateMemberRequest $request, MemberProfile $member): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($data, $member, $request): void {
            $member->user->update(['name' => $data['name'], 'email' => $data['email']]);
            $member->update([
                'phone' => $data['phone'] ?? null,
                'state' => $data['state'] ?? null,
                'city' => $data['city'] ?? null,
                'admin_notes' => $data['admin_notes'] ?? null,
            ]);

            AdminActivity::create([
                'admin_id' => $request->user()->id,
                'action' => 'Updated member details',
                'target' => $data['name'],
            ]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Member details updated.']);

        return redirect()->route('admin.members.show', $member);
    }

    public function terminate(
        RemoveMemberRequest $request,
        MemberProfile $member,
        MembershipEligibilityService $eligibility,
    ): RedirectResponse {
        $terminated = $eligibility->terminate($member, $request->user(), $request->validated('reason'));

        Inertia::flash('toast', $terminated
            ? ['type' => 'info', 'message' => "{$member->user->name}'s membership was terminated."]
            : ['type' => 'error', 'message' => 'This membership cannot be terminated from its current status.']);

        return redirect()->route('admin.members.show', $member);
    }

    public function restore(
        RestoreMemberRequest $request,
        MemberProfile $member,
        MembershipRestoreService $restorer,
    ): RedirectResponse {
        $restorer->restore(
            $member,
            $request->user(),
            $request->validated('reference'),
            $request->validated('paidAt'),
            $request->file('proof'),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$member->user->name}'s membership was restored."]);

        return redirect()->route('admin.members.show', $member);
    }

    public function show(
        MemberProfile $member,
        CampaignContributionDirectoryService $contributions,
        ClaimDirectoryService $claims,
        MembershipRestoreService $restorer,
    ): Response {
        $member->load(['user', 'nextOfKin', 'familyMembers', 'joiningFeeObligation.memberProfile.user']);

        return Inertia::render('admin/members/show', [
            'member' => MemberProfileResource::make($member)->resolve(),
            'membershipHistory' => app(MembershipPeriodService::class)->history($member),
            'familyRecords' => app(FamilyMemberService::class)->records($member),
            'familyHistory' => app(FamilyMemberService::class)->history($member),
            'joiningFee' => $member->joiningFeeObligation === null
                ? null
                : JoiningFeeResource::make($member->joiningFeeObligation)->resolve(),
            'feeHistory' => $member->feeObligations()
                ->with(['memberProfile.user', 'submissions'])
                ->latest('id')
                ->get()
                ->map(fn ($fee): array => JoiningFeeResource::make($fee)->resolve())
                ->all(),
            'restore' => $restorer->preview($member),
            'contributions' => $contributions->forMember($member),
            'receipts' => $contributions->receiptsForMember($member),
            'claims' => $claims->forMember($member)
                ->map(fn ($claim): array => ClaimResource::make($claim)->resolve())
                ->all(),
        ]);
    }
}
