<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReplyContactMessageRequest;
use App\Http\Resources\ContactMessageResource;
use App\Models\ContactMessage;
use App\Services\ContactMessageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContactMessageController extends Controller
{
    public function __construct(private ContactMessageService $messages) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $paginator = $this->messages->paginateAdmin($search, $status);

        return Inertia::render('admin/contact-messages/index', [
            'items' => ContactMessageResource::collection($paginator->items())->resolve(),
            'pagination' => ContactMessageResource::pagination($paginator),
            'filters' => ['search' => $search, 'status' => $status],
            'unreadCount' => $this->messages->unreadCount(),
        ]);
    }

    public function show(ContactMessage $contactMessage): Response
    {
        $this->messages->markRead($contactMessage);

        return Inertia::render('admin/contact-messages/show', [
            'contactMessage' => ContactMessageResource::make($contactMessage->load('replier'))->resolve(),
        ]);
    }

    public function reply(ReplyContactMessageRequest $request, ContactMessage $contactMessage): RedirectResponse
    {
        $sent = $this->messages->reply($contactMessage, $request->user(), $request->validated('reply'));

        Inertia::flash('toast', $sent
            ? ['type' => 'success', 'message' => 'Reply sent.']
            : ['type' => 'error', 'message' => 'This message was already answered.']);

        return redirect()->route('admin.contact-messages.show', $contactMessage);
    }

    public function destroy(Request $request, ContactMessage $contactMessage): RedirectResponse
    {
        $this->messages->delete($contactMessage, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Message deleted.']);

        return redirect()->route('admin.contact-messages.index');
    }
}
