<?php

namespace App\Http\Resources;

use App\Models\ContactMessage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ContactMessage
 */
class ContactMessageResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @param  LengthAwarePaginator<int, ContactMessage>  $paginator
     * @return array{currentPage: int, lastPage: int, total: int, perPage: int}
     */
    public static function pagination(LengthAwarePaginator $paginator): array
    {
        return [
            'currentPage' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
            'total' => $paginator->total(),
            'perPage' => $paginator->perPage(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var ContactMessage $message */
        $message = $this->resource;

        return [
            'id' => (string) $message->id,
            'name' => $message->name,
            'email' => $message->email,
            'phone' => $message->phone,
            'subject' => $message->subject,
            'message' => $message->message,
            'status' => $message->status(),
            'submittedAt' => $message->created_at?->toIso8601String(),
            'reply' => $message->reply,
            'repliedAt' => $message->replied_at?->toIso8601String(),
            'repliedBy' => $this->whenLoaded('replier', fn () => $message->replier?->name),
        ];
    }
}
