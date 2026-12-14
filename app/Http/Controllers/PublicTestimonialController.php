<?php

namespace App\Http\Controllers;

use App\Http\Resources\TestimonialResource;
use App\Services\TestimonialService;
use Inertia\Inertia;
use Inertia\Response;

class PublicTestimonialController extends Controller
{
    public function __construct(private TestimonialService $testimonials) {}

    public function index(): Response
    {
        $paginator = $this->testimonials->paginatePublic();

        return Inertia::render('public/testimonials', [
            'testimonials' => array_map(TestimonialResource::public(...), $paginator->items()),
            'pagination' => TestimonialResource::pagination($paginator),
        ]);
    }
}
