<?php

namespace Database\Seeders;

use App\Models\Faq;
use Illuminate\Database\Seeder;

/**
 * Safe to run repeatedly: an item is only added when its question is not there
 * yet, so edits made from the admin screen are never overwritten.
 */
class FaqSeeder extends Seeder
{
    public function run(): void
    {
        foreach ($this->items() as $item) {
            Faq::firstOrCreate(['question' => $item['question']], $item);
        }
    }

    /**
     * @return list<array{category: string, question: string, answer: string, sort_order: int}>
     */
    private function items(): array
    {
        return [
            [
                'category' => 'Membership',
                'question' => 'How much does it cost to join Sisi Ni Ndugu?',
                'answer' => 'There is a one-time $20 joining fee. There are no monthly or annual subscription fees.',
                'sort_order' => 1,
            ],
            [
                'category' => 'Membership',
                'question' => 'What is the probationary period?',
                'answer' => 'New members complete a 90-day probationary period during which they must make all required campaign contributions to become fully eligible.',
                'sort_order' => 2,
            ],
            [
                'category' => 'Membership',
                'question' => 'Who can join SNN?',
                'answer' => 'SNN serves the Tanzanian community in Washington DC, Maryland, and Virginia. Specific geographic eligibility is being finalized with the client.',
                'sort_order' => 3,
            ],
            [
                'category' => 'Contributions',
                'question' => 'How are contribution amounts determined?',
                'answer' => 'Administrators manually set the required contribution amount for each campaign, often based on the number of eligible members.',
                'sort_order' => 4,
            ],
            [
                'category' => 'Contributions',
                'question' => 'How long do I have to contribute to a campaign?',
                'answer' => 'The contribution deadline is seven days after the campaign is announced.',
                'sort_order' => 5,
            ],
            [
                'category' => 'Contributions',
                'question' => 'Can I make a partial contribution?',
                'answer' => 'No. Partial payments are not supported. Each member makes one required contribution per campaign.',
                'sort_order' => 6,
            ],
            [
                'category' => 'Payments',
                'question' => 'What payment method does SNN use?',
                'answer' => 'SNN uses Zelle only. After sending your contribution via Zelle, you submit the payment reference through the member portal for administrative verification.',
                'sort_order' => 7,
            ],
            [
                'category' => 'Payments',
                'question' => 'Are payments processed through the website?',
                'answer' => 'No. Zelle payments are made externally. The website only tracks contributions and provides a manual verification workflow.',
                'sort_order' => 8,
            ],
            [
                'category' => 'Bereavement Support',
                'question' => 'Which family members are covered?',
                'answer' => 'Bereavement support covers the death of an eligible member, or the member\'s spouse, child, brother, sister, mother, or father.',
                'sort_order' => 9,
            ],
            [
                'category' => 'Bereavement Support',
                'question' => 'What happens if I miss a required contribution?',
                'answer' => 'Missing a required contribution may result in membership removal. Removal is an administrative decision, not automatic. Removed members must wait 90 days before reapplying.',
                'sort_order' => 10,
            ],
        ];
    }
}
