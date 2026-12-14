<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SendComposedEmailRequest;
use App\Services\ComposedEmailService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class EmailNotificationController extends Controller
{
    public function __construct(private ComposedEmailService $composer) {}

    public function index(): Response
    {
        return Inertia::render('admin/email-notifications/index');
    }

    public function compose(): Response
    {
        return Inertia::render('admin/email-notifications/compose', [
            'groups' => $this->composer->groups(),
        ]);
    }

    public function send(SendComposedEmailRequest $request): RedirectResponse
    {
        $sent = $this->composer->send(
            $request->validated('group'),
            $request->validated('subject'),
            $request->validated('body'),
            $request->user(),
        );

        if ($sent === 0) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'There is nobody in this group.']);

            return back();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => "Email queued for {$sent} recipient(s)."]);

        return redirect()->route('admin.email-notifications.index');
    }
}
