<?php

namespace Database\Seeders;

use App\Enums\TeamSectionEnum;
use App\Models\TeamMember;
use Illuminate\Database\Seeder;

/**
 * Safe to run repeatedly: members are matched on their slug, and every field
 * edited from the admin screen is left alone once the row exists.
 */
class TeamMemberSeeder extends Seeder
{
    public function run(): void
    {
        foreach ($this->members() as $member) {
            $existing = TeamMember::where('slug', $member['slug'])->first();

            if ($existing === null) {
                TeamMember::create($member);
            }
        }
    }

    /**
     * Role, bio and photo for the community support team were not supplied;
     * they are added from the admin screen when available.
     *
     * @return list<array<string, mixed>>
     */
    private function members(): array
    {
        return [
            [
                'section' => TeamSectionEnum::FOUNDER,
                'slug' => 'khadija-gibson-white',
                'name' => 'Khadija Gibson-White',
                'role' => 'Founder',
                'headline' => 'Founder | Sisi Ni Ndugu (SNN)',
                'bio' => [
                    'Khadija Gibson-White is an accomplished corporate finance and program management professional, entrepreneur, and digital content creator with over 20 years of professional experience. Her expertise spans financial management, business operations, program development, entrepreneurship, social media branding, and digital marketing.',
                    'With a passion for community development and bringing people together, Khadija founded Sisi Ni Ndugu in 2025 with a vision of establishing a sustainable and reliable bereavement support system for the Tanzanian community across Washington, D.C., Maryland, and Virginia (DMV).',
                    'As an entrepreneur and community leader, she leverages her professional experience, business acumen, and marketing expertise to drive organizational growth, strengthen community engagement, and build meaningful relationships.',
                    'Khadija believes that no family should face the financial burden of losing a loved one alone. Through her leadership, she is committed to upholding transparency, accountability, integrity, and equitable support for every member.',
                    'Her vision for Sisi Ni Ndugu extends beyond financial assistance—it is about building a united, empowered, and compassionate community while fostering a lasting legacy of collective responsibility and mutual support for generations to come.',
                ],
                'quote' => 'Together, we are stronger. Together, we are family.',
                'focus_areas' => [
                    'Financial management',
                    'Program development',
                    'Community leadership',
                    'Digital marketing',
                ],
                'photo_url' => '/images/co-founder/Khadija-Gibson-White.png',
                'sort_order' => 1,
            ],
            [
                'section' => TeamSectionEnum::FOUNDER,
                'slug' => 'omby-nyongole',
                'name' => 'Omby Nyongole',
                'role' => 'Founder',
                'headline' => 'Founder | Sisi Ni Ndugu (SNN)',
                'bio' => [
                    'Omby is a healthcare professional with years of experience in patient care across hospital, behavioral health, and hospice settings. Her work with patients and their families has shaped how she leads SNN and supports families through the loss of a loved one.',
                ],
                'quote' => 'When one of us grieves, all of us show up.',
                'focus_areas' => [
                    'Patient care',
                    'Hospice support',
                    'Family support',
                    'Bereavement leadership',
                ],
                'photo_url' => '/images/co-founder/Omby\'s-picture.jpeg',
                'sort_order' => 2,
            ],
            [
                'section' => TeamSectionEnum::COMMUNITY_SUPPORT,
                'slug' => 'betty-lulandala',
                'name' => 'Betty Lulandala',
                'sort_order' => 1,
            ],
            [
                'section' => TeamSectionEnum::COMMUNITY_SUPPORT,
                'slug' => 'mkamiti-williams',
                'name' => 'Mkamiti Williams',
                'sort_order' => 2,
            ],
            [
                'section' => TeamSectionEnum::COMMUNITY_SUPPORT,
                'slug' => 'anna-makoye',
                'name' => 'Anna Makoye',
                'sort_order' => 3,
            ],
        ];
    }
}
