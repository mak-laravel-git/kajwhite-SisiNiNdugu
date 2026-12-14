<?php

namespace App\Http\Controllers;

use App\Http\Resources\TestimonialResource;
use App\Services\TestimonialService;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(TestimonialService $testimonials): Response
    {
        return Inertia::render('public/home', [
            'testimonials' => $testimonials->latestPublic()
                ->map(TestimonialResource::public(...))
                ->all(),
        ]);
    }
}
