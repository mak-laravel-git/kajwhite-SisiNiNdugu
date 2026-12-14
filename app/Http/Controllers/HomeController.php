<?php

namespace App\Http\Controllers;

use App\Http\Resources\AnnouncementResource;
use App\Http\Resources\TestimonialResource;
use App\Models\Announcement;
use App\Services\AnnouncementService;
use App\Services\TestimonialService;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(TestimonialService $testimonials, AnnouncementService $announcements): Response
    {
        return Inertia::render('public/home', [
            'announcements' => $announcements->latestPublished()
                ->map(fn (Announcement $item): array => AnnouncementResource::published($item))
                ->all(),
            'testimonials' => $testimonials->latestPublic()
                ->map(TestimonialResource::public(...))
                ->all(),
        ]);
    }
}
