<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\UpdateNextOfKinRequest;
use App\Services\NextOfKinService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NextOfKinController extends Controller
{
    public function __construct(private NextOfKinService $nextOfKin) {}

    public function edit(Request $request): Response
    {
        return Inertia::render('member/next-of-kin', [
            'nextOfKin' => $this->nextOfKin->forProfile($request->user()->memberProfile),
        ]);
    }

    public function update(UpdateNextOfKinRequest $request): RedirectResponse
    {
        $profile = $request->user()->memberProfile ?? abort(404);

        $this->nextOfKin->save($profile, $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Next of kin updated.']);

        return back();
    }
}
