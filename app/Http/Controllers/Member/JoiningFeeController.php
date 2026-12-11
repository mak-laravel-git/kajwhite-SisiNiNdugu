<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\SubmitJoiningFeeRequest;
use App\Services\JoiningFeeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class JoiningFeeController extends Controller
{
    public function __construct(private JoiningFeeService $joiningFees) {}

    public function show(Request $request): Response
    {
        return Inertia::render('member/joining-fee', [
            'joiningFee' => $this->joiningFees->forMember($request->user()->memberProfile),
        ]);
    }

    public function submit(SubmitJoiningFeeRequest $request): RedirectResponse
    {
        $profile = $request->user()->memberProfile;

        if ($profile === null) {
            abort(404);
        }

        $this->joiningFees->submit(
            $profile,
            $request->validated('reference'),
            $request->validated('paidAt'),
            $request->file('proof'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Payment confirmation submitted. An administrator will verify it shortly.',
        ]);

        return back();
    }
}
