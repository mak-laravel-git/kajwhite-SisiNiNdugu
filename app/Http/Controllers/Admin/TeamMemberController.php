<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TeamSectionEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTeamMemberRequest;
use App\Http\Resources\TeamMemberResource;
use App\Models\TeamMember;
use App\Services\TeamMemberService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeamMemberController extends Controller
{
    public function __construct(private TeamMemberService $team) {}

    public function index(): Response
    {
        return Inertia::render('admin/team-members/index', [
            'items' => TeamMemberResource::collection($this->team->all())->resolve(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/team-members/create', [
            'sections' => $this->sections(),
        ]);
    }

    public function store(StoreTeamMemberRequest $request): RedirectResponse
    {
        $this->team->create($request->validated(), $request->user(), $request->file('photo'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Team member added.']);

        return redirect()->route('admin.team-members.index');
    }

    public function show(TeamMember $teamMember): Response
    {
        return Inertia::render('admin/team-members/show', [
            'member' => TeamMemberResource::make($teamMember)->resolve(),
            'hasProfile' => $teamMember->hasProfile(),
        ]);
    }

    public function edit(TeamMember $teamMember): Response
    {
        return Inertia::render('admin/team-members/edit', [
            'member' => TeamMemberResource::make($teamMember)->resolve(),
            'sections' => $this->sections(),
        ]);
    }

    public function update(StoreTeamMemberRequest $request, TeamMember $teamMember): RedirectResponse
    {
        $this->team->update(
            $teamMember,
            $request->validated(),
            $request->user(),
            $request->file('photo'),
            $request->boolean('removePhoto'),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Team member updated.']);

        return redirect()->route('admin.team-members.index');
    }

    public function destroy(Request $request, TeamMember $teamMember): RedirectResponse
    {
        $this->team->delete($teamMember, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Team member removed.']);

        return redirect()->route('admin.team-members.index');
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function sections(): array
    {
        return array_map(
            fn (TeamSectionEnum $s): array => ['value' => $s->value, 'label' => $s->label()],
            TeamSectionEnum::cases(),
        );
    }
}
