<?php

namespace App\Http\Resources;

use App\Models\Testimonial;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Testimonial for signed-in pages (the author and admins). The public website
 * uses public(), which carries nothing that identifies the account.
 *
 * @mixin Testimonial
 */
class TestimonialResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @return array{id: string, content: string, authorName: string, publishedAt: string|null}
     */
    public static function public(Testimonial $testimonial): array
    {
        return [
            'id' => (string) $testimonial->id,
            'content' => $testimonial->content,
            'authorName' => $testimonial->authorDisplayName(),
            'publishedAt' => $testimonial->published_at?->toIso8601String(),
        ];
    }

    /**
     * @param  LengthAwarePaginator<int, Testimonial>  $paginator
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
        /** @var Testimonial $testimonial */
        $testimonial = $this->resource;

        return [
            'id' => (string) $testimonial->id,
            'content' => $testimonial->content,
            'status' => $testimonial->status->value,
            'feedback' => $testimonial->feedback,
            'authorName' => $this->whenLoaded('memberProfile', fn () => $testimonial->memberProfile?->user?->name ?? 'Member'),
            'publicName' => $this->whenLoaded('memberProfile', fn () => $testimonial->authorDisplayName()),
            'submittedAt' => $testimonial->created_at?->toIso8601String(),
        ];
    }
}
