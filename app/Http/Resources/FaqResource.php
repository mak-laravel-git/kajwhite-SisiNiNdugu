<?php

namespace App\Http\Resources;

use App\Models\Faq;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Faq */
class FaqResource extends JsonResource
{
    public static $wrap = null;

    /**
     * What the website needs.
     *
     * @return array{id: int, category: string, question: string, answer: string}
     */
    public static function published(Faq $faq): array
    {
        return [
            'id' => $faq->id,
            'category' => $faq->category,
            'question' => $faq->question,
            'answer' => $faq->answer,
        ];
    }

    /**
     * What the admin pages need.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...self::published($this->resource),
            'sortOrder' => $this->sort_order,
            'isPublished' => $this->is_published,
        ];
    }
}
