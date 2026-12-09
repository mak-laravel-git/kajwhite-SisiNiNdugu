<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PortalPageController extends Controller
{
    /**
     * Render a portal detail page, passing the route's `id` parameter as a prop.
     *
     * `Route::inertia()` cannot forward URL parameters, so detail routes
     * declare their component through the route's `component` default and use
     * this controller. The default is read from the route directly because
     * controller arguments are resolved positionally, not by name.
     */
    public function __invoke(Request $request, string $id): Response
    {
        /** @var string $component */
        $component = $request->route()->defaults['component'];

        return Inertia::render($component, ['id' => $id]);
    }
}
