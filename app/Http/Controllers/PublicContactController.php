<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContactMessageRequest;
use App\Services\ContactMessageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PublicContactController extends Controller
{
    private const MAX_PER_WINDOW = 5;

    private const WINDOW_SECONDS = 600;

    public function __construct(private ContactMessageService $messages) {}

    public function create(): Response
    {
        return Inertia::render('public/contact');
    }

    public function store(StoreContactMessageRequest $request): RedirectResponse
    {
        // Hidden field people never see: a filled one means a bot, which is
        // answered like a success so it has nothing to learn from.
        if ($request->filled('website')) {
            return redirect()->route('public.contact');
        }

        $key = 'contact:'.$request->ip();

        if (RateLimiter::tooManyAttempts($key, self::MAX_PER_WINDOW)) {
            throw ValidationException::withMessages([
                'message' => 'You have sent several messages already. Please try again in a few minutes.',
            ]);
        }

        RateLimiter::hit($key, self::WINDOW_SECONDS);
        $this->messages->submit($request->validated());

        return redirect()->route('public.contact');
    }
}
