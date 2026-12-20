<?php

namespace App\Http\Resources;

use App\Models\SmsLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SmsLog
 */
class SmsLogResource extends JsonResource
{
    public static $wrap = null;

    /**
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
        /** @var SmsLog $log */
        $log = $this->resource;

        return [
            'id' => (string) $log->id,
            'recipient' => $log->user?->name,
            'to' => $log->to,
            'event' => $log->event,
            'body' => $log->body,
            'driver' => $log->driver,
            'status' => $log->status,
            'error' => $log->error,
            'createdAt' => $log->created_at?->toIso8601String(),
        ];
    }
}
