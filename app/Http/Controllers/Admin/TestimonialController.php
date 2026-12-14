<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RejectTestimonialRequest;
use App\Http\Resources\TestimonialResource;
use App\Models\Testimonial;
use App\Services\TestimonialService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TestimonialController extends Controller
{
    public function __construct(private TestimonialService $testimonials) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $paginator = $this->testimonials->paginateAdmin($search, $status);

        return Inertia::render('admin/testimonials/index', [
            'items' => TestimonialResource::collection($paginator->items())->resolve(),
            'pagination' => TestimonialResource::pagination($paginator),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function show(Testimonial $testimonial): Response
    {
        return Inertia::render('admin/testimonials/show', [
            'testimonial' => TestimonialResource::make($testimonial->load('memberProfile.user'))->resolve(),
        ]);
    }

    public function approve(Request $request, Testimonial $testimonial): RedirectResponse
    {
        return $this->done(
            $this->testimonials->approve($testimonial, $request->user()),
            'Testimonial published.',
            $testimonial,
        );
    }

    public function reject(RejectTestimonialRequest $request, Testimonial $testimonial): RedirectResponse
    {
        return $this->done(
            $this->testimonials->reject($testimonial, $request->user(), $request->validated('feedback')),
            'Testimonial rejected.',
            $testimonial,
        );
    }

    public function hide(Request $request, Testimonial $testimonial): RedirectResponse
    {
        return $this->done(
            $this->testimonials->hide($testimonial, $request->user()),
            'Testimonial hidden from the website.',
            $testimonial,
        );
    }

    public function destroy(Request $request, Testimonial $testimonial): RedirectResponse
    {
        $this->testimonials->remove($testimonial, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Testimonial removed.']);

        return redirect()->route('admin.testimonials.index');
    }

    private function done(bool $changed, string $message, Testimonial $testimonial): RedirectResponse
    {
        Inertia::flash('toast', $changed
            ? ['type' => 'success', 'message' => $message]
            : ['type' => 'error', 'message' => 'That is not possible from its current status.']);

        return redirect()->route('admin.testimonials.show', $testimonial);
    }
}
