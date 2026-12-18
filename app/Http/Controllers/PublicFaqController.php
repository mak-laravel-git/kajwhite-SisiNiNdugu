<?php

namespace App\Http\Controllers;

use App\Http\Resources\FaqResource;
use App\Models\Faq;
use App\Services\FaqService;
use Inertia\Inertia;
use Inertia\Response;

class PublicFaqController extends Controller
{
    public function __construct(private FaqService $faqs) {}

    public function index(): Response
    {
        return Inertia::render('public/faq', [
            'faqs' => $this->faqs->published()
                ->map(fn (Faq $faq): array => FaqResource::published($faq))
                ->values(),
        ]);
    }
}
