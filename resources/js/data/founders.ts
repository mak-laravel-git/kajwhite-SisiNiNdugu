export interface Founder {
    slug: string;
    name: string;
    initials: string;
    role: string;
    headline: string;
    bio: string[];
    quote?: string;
    focusAreas: string[];
    photoUrl?: string;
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
        photoUrl: '/images/co-founder/Khadija-Gibson-White.png',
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
        photoUrl: "/images/co-founder/Omby's-picture.jpeg",
        bio: [
            'Omby is a healthcare professional with years of experience in patient care across hospital, behavioral health, and hospice settings. Her work with patients and their families has shaped how she leads SNN and supports families through the loss of a loved one.',
        ],
        quote: 'When one of us grieves, all of us show up.',
        focusAreas: [
            'Patient care',
            'Hospice support',
            'Family support',
            'Bereavement leadership',
        ],
        isDemo: false,
    },
];

export function getFounder(slug: string): Founder | undefined {
    return founders.find((founder) => founder.slug === slug);
}
