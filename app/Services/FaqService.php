<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\Faq;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class FaqService
{
    /**
     * @return Collection<int, Faq>
     */
    public function published(): Collection
    {
        return Faq::query()->published()->ordered()->get();
    }

    /**
     * @return Collection<int, Faq>
     */
    public function all(): Collection
    {
        return Faq::query()->orderBy('category')->ordered()->get();
    }

    /**
     * Categories already in use, offered as suggestions in the admin form.
     *
     * @return list<string>
     */
    public function categories(): array
    {
        return Faq::query()->distinct()->orderBy('category')->pluck('category')->all();
    }

    /**
     * @param  array<string, mixed>  $data  validated form data
     */
    public function create(array $data, User $admin): Faq
    {
        $faq = Faq::create($this->attributes($data));

        $this->recordActivity($admin, 'Added FAQ', $faq);

        return $faq;
    }

    /**
     * @param  array<string, mixed>  $data  validated form data
     */
    public function update(Faq $faq, array $data, User $admin): void
    {
        $faq->update($this->attributes($data));

        $this->recordActivity($admin, 'Updated FAQ', $faq);
    }

    public function delete(Faq $faq, User $admin): void
    {
        $this->recordActivity($admin, 'Removed FAQ', $faq);
        $faq->delete();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data): array
    {
        return [
            'category' => trim((string) $data['category']),
            'question' => trim((string) $data['question']),
            'answer' => trim((string) $data['answer']),
            'sort_order' => (int) ($data['sortOrder'] ?? 0),
            'is_published' => (bool) ($data['isPublished'] ?? true),
        ];
    }

    private function recordActivity(User $admin, string $action, Faq $faq): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => mb_substr($faq->question, 0, 120),
        ]);
    }
}
