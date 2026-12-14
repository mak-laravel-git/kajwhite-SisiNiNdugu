<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\ContactMessage;
use App\Models\User;
use App\Notifications\ContactMessageReceivedNotification;
use App\Notifications\ContactMessageReplyNotification;
use App\Support\PortalAdmin;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class ContactMessageService
{
    private const ADMIN_PER_PAGE = 15;

    /**
     * @param  array{name: string, email: string, phone?: string|null, subject: string, message: string}  $data
     */
    public function submit(array $data): ContactMessage
    {
        $message = ContactMessage::create($data);

        Notification::send(
            User::query()->whereHas('roles', fn (Builder $role) => $role->whereIn('name', PortalAdmin::roles()))->get(),
            new ContactMessageReceivedNotification($message->id, $message->name, $message->subject),
        );

        return $message;
    }

    /**
     * @return LengthAwarePaginator<int, ContactMessage>
     */
    public function paginateAdmin(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return ContactMessage::query()
            ->when($status === 'unread', fn (Builder $query) => $query->whereNull('read_at'))
            ->when($status === 'read', fn (Builder $query) => $query->whereNotNull('read_at')->whereNull('replied_at'))
            ->when($status === 'replied', fn (Builder $query) => $query->whereNotNull('replied_at'))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('subject', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->latest('id')
            ->paginate(self::ADMIN_PER_PAGE)
            ->withQueryString();
    }

    public function unreadCount(): int
    {
        return ContactMessage::query()->whereNull('read_at')->count();
    }

    public function markRead(ContactMessage $message): void
    {
        if ($message->read_at === null) {
            $message->update(['read_at' => now()]);
        }
    }

    /**
     * @return bool false when it was already answered
     */
    public function reply(ContactMessage $message, User $admin, string $reply): bool
    {
        return DB::transaction(function () use ($message, $admin, $reply): bool {
            // Locked so two admins cannot both send an answer.
            $locked = ContactMessage::query()->whereKey($message->getKey())->lockForUpdate()->first();

            if ($locked === null || $locked->replied_at !== null) {
                return false;
            }

            $locked->update([
                'read_at' => $locked->read_at ?? now(),
                'reply' => $reply,
                'replied_at' => now(),
                'replied_by' => $admin->id,
            ]);

            $this->recordActivity($admin, 'Replied to contact message', $locked);

            Notification::route('mail', $locked->email)->notify(
                new ContactMessageReplyNotification($locked->name, $locked->subject, $reply),
            );

            return true;
        });
    }

    public function delete(ContactMessage $message, User $admin): void
    {
        DB::transaction(function () use ($message, $admin): void {
            $this->recordActivity($admin, 'Deleted contact message', $message);
            $message->delete();
        });
    }

    private function recordActivity(User $admin, string $action, ContactMessage $message): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => $message->name,
        ]);
    }
}
