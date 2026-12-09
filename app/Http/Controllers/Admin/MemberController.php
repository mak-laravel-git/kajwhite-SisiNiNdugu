<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use App\Services\MemberDirectoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    public function __construct(private MemberDirectoryService $directory) {}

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

    public function show(MemberProfile $member): Response
    {
        $member->load(['user', 'nextOfKin', 'familyMembers']);

        return Inertia::render('admin/members/show', [
            'member' => MemberProfileResource::make($member)->resolve(),
        ]);
    }
}
