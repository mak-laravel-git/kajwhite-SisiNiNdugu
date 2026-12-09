<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardRedirectController extends Controller
{
    /**
     * Send the user to their portal dashboard, or show the generic
     * dashboard when their roles map to no portal.
     */
    public function __invoke(Request $request): RedirectResponse|Response
    {
        $portal = $request->user()->portal();

        if ($portal === null) {
            return Inertia::render('dashboard');
        }

        return redirect()->route($portal->homeRoute());
    }
}
