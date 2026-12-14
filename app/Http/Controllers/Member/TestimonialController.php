<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\StoreTestimonialRequest;
use App\Http\Resources\TestimonialResource;
use App\Models\Testimonial;
use App\Services\TestimonialService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TestimonialController extends Controller
{
    public function __construct(private TestimonialService $testimonials) {}

    public function index(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        return Inertia::render('member/testimonials/index', [
            'testimonials' => $profile === null
                ? []
                : TestimonialResource::collection($this->testimonials->forMember($profile))->resolve(),
            'blockedReason' => $this->testimonials->blockedReason($profile),
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $blocked = $this->testimonials->blockedReason($request->user()->memberProfile);

        if ($blocked !== null) {
            return $this->toIndex('info', $blocked);
        }

        return Inertia::render('member/testimonials/create', ['testimonial' => null]);
    }

    public function store(StoreTestimonialRequest $request): RedirectResponse
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 403);

        $this->testimonials->submit($profile, $request->validated('content'));

        return $this->toIndex('success', 'Your testimonial was submitted for review.');
    }

    public function edit(Testimonial $testimonial): Response
    {
        Gate::authorize('manage', $testimonial);

        return Inertia::render('member/testimonials/create', [
            'testimonial' => TestimonialResource::make($testimonial)->resolve(),
        ]);
    }

    public function update(StoreTestimonialRequest $request, Testimonial $testimonial): RedirectResponse
    {
        Gate::authorize('manage', $testimonial);

        return $this->testimonials->update($testimonial, $request->validated('content'))
            ? $this->toIndex('success', 'Your testimonial was updated.')
            : $this->toIndex('error', 'This testimonial was already reviewed.');
    }

    public function destroy(Testimonial $testimonial): RedirectResponse
    {
        Gate::authorize('manage', $testimonial);

        return $this->testimonials->withdraw($testimonial)
            ? $this->toIndex('success', 'Your testimonial was deleted.')
            : $this->toIndex('error', 'This testimonial was already reviewed.');
    }

    private function toIndex(string $type, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);

        return redirect()->route('member.testimonials.index');
    }
}
