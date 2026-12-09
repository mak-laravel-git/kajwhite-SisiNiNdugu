export interface Founder {
    slug: string;
    name: string;
    initials: string;
    role: string;
    headline: string;
    bio: string[];
    quote?: string;
    focusAreas: string[];
    /** Demo content shown until the official biography is supplied. */
    isDemo: boolean;
}

export const founders: Founder[] = [
    {
        slug: 'khadija-gibson-white',
        name: 'Khadija Gibson-White',
        initials: 'KG',
        role: 'Co-Founder',
        headline: 'Co-Founder | Sisi Ni Ndugu (SNN)',
        bio: [
            'Khadija Gibson-White is an accomplished corporate finance and program management professional, entrepreneur, and digital content creator with over 20 years of professional experience. Her expertise spans financial management, business operations, program development, entrepreneurship, social media branding, and digital marketing.',
            'With a passion for community development and bringing people together, Khadija co-founded Sisi Ni Ndugu in 2025 with a vision of establishing a sustainable and reliable bereavement support system for the Tanzanian community across Washington, D.C., Maryland, and Virginia (DMV).',
            'As an entrepreneur and community leader, she leverages her professional experience, business acumen, and marketing expertise to drive organizational growth, strengthen community engagement, and build meaningful relationships.',
            'Khadija believes that no family should face the financial burden of losing a loved one alone. Through her leadership, she is committed to upholding transparency, accountability, integrity, and equitable support for every member.',
            'Her vision for Sisi Ni Ndugu extends beyond financial assistance—it is about building a united, empowered, and compassionate community while fostering a lasting legacy of collective responsibility and mutual support for generations to come.',
        ],
        quote: 'Together, we are stronger. Together, we are family.',
        focusAreas: [
            'Financial management',
            'Program development',
            'Community leadership',
            'Digital marketing',
        ],
        isDemo: false,
    },
    {
        slug: 'omby-nyongole',
        name: 'Omby Nyongole',
        initials: 'ON',
        role: 'Co-Founder',
        headline: 'Co-Founder | Sisi Ni Ndugu (SNN)',
        bio: [
            'Omby Nyongole is a co-founder of Sisi Ni Ndugu and a dedicated member of the Tanzanian community in the Washington, D.C., Maryland, and Virginia (DMV) area.',
            'Together with Khadija Gibson-White, Omby oversees membership, coordinates bereavement campaigns, and guides the program’s day-to-day operations, working alongside the administrative volunteers to make sure families receive timely support during a loss.',
            'Omby is committed to showing up for fellow members in difficult moments and to keeping the community connected, informed, and cared for.',
        ],
        quote: 'When one of us grieves, all of us show up.',
        focusAreas: [
            'Membership care',
            'Campaign coordination',
            'Community support',
        ],
        isDemo: true,
    },
];

export function getFounder(slug: string): Founder | undefined {
    return founders.find((founder) => founder.slug === slug);
}
