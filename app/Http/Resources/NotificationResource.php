<?php

namespace App\Http\Resources;

use App\Notifications\PortalNotification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Notifications\DatabaseNotification;

/**
 * @mixin DatabaseNotification
 */
class NotificationResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @return array{id: string, category: string, title: string, message: string, url: string|null, read: bool, createdAt: string|null}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category' => $this->data['category'] ?? PortalNotification::CATEGORY_GENERAL,
            'title' => $this->data['title'] ?? '',
            'message' => $this->data['message'] ?? '',
            'url' => $this->data['url'] ?? null,
            'read' => $this->read_at !== null,
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
