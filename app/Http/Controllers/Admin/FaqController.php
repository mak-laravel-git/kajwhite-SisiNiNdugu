<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreFaqRequest;
use App\Http\Resources\FaqResource;
use App\Models\Faq;
use App\Services\FaqService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FaqController extends Controller
{
    public function __construct(private FaqService $faqs) {}

    public function index(): Response
    {
        return Inertia::render('admin/faqs/index', [
            'items' => FaqResource::collection($this->faqs->all())->resolve(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/faqs/create', [
            'categories' => $this->faqs->categories(),
        ]);
    }

    public function store(StoreFaqRequest $request): RedirectResponse
    {
        $this->faqs->create($request->validated(), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'FAQ added.']);

        return redirect()->route('admin.faqs.index');
    }

    public function edit(Faq $faq): Response
    {
        return Inertia::render('admin/faqs/edit', [
            'faq' => FaqResource::make($faq)->resolve(),
            'categories' => $this->faqs->categories(),
        ]);
    }

    public function update(StoreFaqRequest $request, Faq $faq): RedirectResponse
    {
        $this->faqs->update($faq, $request->validated(), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'FAQ updated.']);

        return redirect()->route('admin.faqs.index');
    }

    public function destroy(Request $request, Faq $faq): RedirectResponse
    {
        $this->faqs->delete($faq, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'FAQ removed.']);

        return redirect()->route('admin.faqs.index');
    }
}
