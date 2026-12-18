<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ChangeRequestStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApplyMembershipChangeRequest;
use App\Http\Requests\Admin\DeclineMembershipChangeRequest;
use App\Http\Resources\MembershipChangeRequestResource;
use App\Models\MembershipChangeRequest;
use App\Services\FamilyMemberService;
use App\Services\MembershipChangeRequestDirectoryService;
use App\Services\MembershipChangeRequestService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChangeRequestController extends Controller
{
    public function __construct(
        private MembershipChangeRequestDirectoryService $directory,
        private MembershipChangeRequestService $changeRequests,
        private FamilyMemberService $family,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', ChangeRequestStatusEnum::PENDING->value);

        return Inertia::render('admin/change-requests/index', [
            ...MembershipChangeRequestResource::page($this->directory->paginate($search, $status)),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function show(MembershipChangeRequest $changeRequest): Response
    {
        $changeRequest->load([
            'memberProfile.user',
            'memberProfile.nextOfKin',
            'memberProfile.familyMembers',
            'requester',
            'reviewer',
        ]);

        return Inertia::render('admin/change-requests/show', [
            'changeRequest' => (new MembershipChangeRequestResource($changeRequest, withCurrent: true))->resolve(),
            'familyHistory' => $this->family->history($changeRequest->memberProfile),
            'previousRequests' => $this->previousRequests($changeRequest),
        ]);
    }

    public function apply(ApplyMembershipChangeRequest $request, MembershipChangeRequest $changeRequest): RedirectResponse
    {
        if (! $this->changeRequests->apply($changeRequest, $request->user(), $request->validated('notes'))) {
            return $this->alreadyResolved();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Change request applied.',
        ]);

        return redirect()->route('admin.change-requests.show', $changeRequest);
    }

    public function decline(DeclineMembershipChangeRequest $request, MembershipChangeRequest $changeRequest): RedirectResponse
    {
        if (! $this->changeRequests->decline($changeRequest, $request->user(), $request->validated('notes'))) {
            return $this->alreadyResolved();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Change request declined.',
        ]);

        return redirect()->route('admin.change-requests.show', $changeRequest);
    }

    /**
     * The member's other requests, newest first, so the admin sees what was
     * asked and decided before.
     *
     * @return list<array<string, mixed>>
     */
    private function previousRequests(MembershipChangeRequest $changeRequest): array
    {
        return collect($this->directory->forProfile($changeRequest->memberProfile))
            ->reject(fn (MembershipChangeRequest $other): bool => $other->id === $changeRequest->id)
            ->map(fn (MembershipChangeRequest $other): array => [
                'id' => (string) $other->id,
                'status' => $other->status->value,
                'message' => $other->message,
                'submittedAt' => $other->created_at?->toIso8601String(),
                'resolvedAt' => $other->resolved_at?->toIso8601String(),
                'adminResponse' => $other->admin_response,
                'reviewerName' => $other->reviewer?->name,
                'sections' => array_values(array_intersect(
                    ['profile', 'next_of_kin', 'family'],
                    array_keys($other->proposed ?? []),
                )),
            ])
            ->values()
            ->all();
    }

    private function alreadyResolved(): RedirectResponse
    {
        Inertia::flash('toast', [
            'type' => 'error',
            'message' => 'This change request was already resolved.',
        ]);

        return back();
    }
}
