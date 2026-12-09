import type { AppData } from './types';

// Mock "today" — all deadlines, probation periods, and overdue flags computed relative to this
export const MOCK_TODAY = '2026-02-15';

const dayOffset = (offset: number): string => {
    const d = new Date('2026-02-15T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + offset);

    return d.toISOString().slice(0, 10);
};

const isoOffset = (offset: number): string => {
    const d = new Date('2026-02-15T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + offset);

    return d.toISOString();
};

export const INITIAL_DATA: AppData = {
    mockToday: MOCK_TODAY,
    settings: {
        organizationName: 'Sisi Ni Ndugu',
        officialEmail: 'ssnindugu@gmail.com',
        contactNumbers: ['+1 301-281-7158', '+1 240-795-9070'],
        timezone: 'America/New_York',
        currency: 'USD',
        dateFormat: 'MMM D, YYYY',
        joiningFee: 20,
        probationPeriodDays: 90,
        reapplicationWaitingPeriodDays: 90,
        campaignDeadlineDays: 7,
        administrativeFeePerContribution: 1,
        zelleRecipientName: 'Sisi Ni Ndugu (Demo)',
        zelleEmail: 'demo@snn.example',
        joiningFeeTiming: 'configurable',
        probationStartEvent: 'approval_date',
        existingMemberJoiningFeeExempt: false,
        existingMemberProbationExempt: false,
        lateContributionHandling: 'flag_only',
        feeSettlement: 'deducted_from_funds',
    },
    websiteContent: {
        homeHeroHeadline: 'Together, We Are Family.',
        homeHeroSubtext:
            "Standing together to support our Tanzanian community through life's most difficult moments.",
        aboutText:
            'Sisi Ni Ndugu means "We are family." Founded in 2025, we are a Tanzanian bereavement support group serving Washington, DC, Maryland, and Virginia. We are nonpolitical and nonreligious, united by our Tanzanian roots and a commitment to showing up for one another in times of loss. When an eligible member experiences a qualifying loss, our members contribute together, and the funds go directly to the next of kin.',
        missionText:
            'To ease the financial burden of bereavement by bringing our members together to provide dependable and equitable support to eligible families.',
        visionText:
            'A connected Tanzanian community in the DMV where every member knows they can count on their community for support when they lose a loved one.',
        membershipOverview:
            'Sisi Ni Ndugu is a community-driven bereavement support group. Members pay a one-time $20 joining fee and commit to contributing to bereavement campaigns when a fellow member experiences a qualifying loss. After a 90-day probationary period and meeting all contribution requirements, members become eligible to receive support.',
        faqItems: [
            {
                category: 'Membership',
                question: 'How much does it cost to join Sisi Ni Ndugu?',
                answer: 'There is a one-time $20 joining fee. There are no monthly or annual subscription fees.',
            },
            {
                category: 'Membership',
                question: 'What is the probationary period?',
                answer: 'New members complete a 90-day probationary period during which they must make all required campaign contributions to become fully eligible.',
            },
            {
                category: 'Membership',
                question: 'Who can join SNN?',
                answer: 'SNN serves the Tanzanian community in Washington DC, Maryland, and Virginia. Specific geographic eligibility is being finalized with the client.',
            },
            {
                category: 'Contributions',
                question: 'How are contribution amounts determined?',
                answer: 'Administrators manually set the required contribution amount for each campaign, often based on the number of eligible members.',
            },
            {
                category: 'Contributions',
                question: 'How long do I have to contribute to a campaign?',
                answer: 'The contribution deadline is seven days after the campaign is announced.',
            },
            {
                category: 'Contributions',
                question: 'Can I make a partial contribution?',
                answer: 'No. Partial payments are not supported. Each member makes one required contribution per campaign.',
            },
            {
                category: 'Payments',
                question: 'What payment method does SNN use?',
                answer: 'SNN uses Zelle only. After sending your contribution via Zelle, you submit the payment reference through the member portal for administrative verification.',
            },
            {
                category: 'Payments',
                question: 'Are payments processed through the website?',
                answer: 'No. Zelle payments are made externally. The website only tracks contributions and provides a manual verification workflow.',
            },
            {
                category: 'Bereavement Support',
                question: 'Which family members are covered?',
                answer: "Bereavement support covers the death of an eligible member, or the member's spouse, child, brother, sister, mother, or father.",
            },
            {
                category: 'Bereavement Support',
                question: 'What happens if I miss a required contribution?',
                answer: 'Missing a required contribution may result in membership removal. Removal is an administrative decision, not automatic. Removed members must wait 90 days before reapplying.',
            },
        ],
    },
    users: [
        {
            id: 'u-admin-1',
            email: 'admin@snn.example',
            password: 'Admin123!',
            role: 'admin',
            name: 'Khadija Gibson-White',
            createdAt: isoOffset(-365),
        },
        {
            id: 'u-admin-2',
            email: 'admin2@snn.example',
            password: 'Admin123!',
            role: 'admin',
            name: 'Omby Nyongole',
            createdAt: isoOffset(-365),
        },
        // Demo member accounts
        {
            id: 'u-member-1',
            email: 'member@snn.example',
            password: 'Member123!',
            role: 'member',
            memberId: 'm-001',
            name: 'Asha Mwakyusa',
            createdAt: isoOffset(-200),
        },
        {
            id: 'u-probation',
            email: 'probation@snn.example',
            password: 'Member123!',
            role: 'member',
            memberId: 'm-038',
            name: 'Joseph Malecela',
            createdAt: isoOffset(-30),
        },
        {
            id: 'u-pending',
            email: 'pending@snn.example',
            password: 'Member123!',
            role: 'member',
            memberId: 'm-040',
            name: 'Grace Mlay',
            createdAt: isoOffset(-3),
        },
        {
            id: 'u-overdue',
            email: 'overdue@snn.example',
            password: 'Member123!',
            role: 'member',
            memberId: 'm-012',
            name: 'Daniel Kimaro',
            createdAt: isoOffset(-150),
        },
        {
            id: 'u-removed',
            email: 'removed@snn.example',
            password: 'Member123!',
            role: 'member',
            memberId: 'm-029',
            name: 'Sarah Kessy',
            createdAt: isoOffset(-280),
        },
        {
            id: 'u-rejected',
            email: 'rejected@snn.example',
            password: 'Member123!',
            role: 'member',
            memberId: 'm-037',
            name: 'Peter Sumaye',
            createdAt: isoOffset(-15),
        },
    ],
    members: [
        // Member 1 — Eligible (demo)
        {
            id: 'm-001',
            userId: 'u-member-1',
            fullName: 'Asha Mwakyusa',
            email: 'member@snn.example',
            phone: '+1 202-555-0101',
            country: 'USA',
            state: 'Maryland',
            city: 'Silver Spring',
            membershipNumber: 1,
            status: 'eligible',
            nextOfKin: {
                name: 'John Mwakyusa',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-0102',
            },
            family: [
                {
                    id: 'f-001-1',
                    name: 'John Mwakyusa',
                    relationship: 'spouse',
                },
                {
                    id: 'f-001-2',
                    name: 'Robert Mwakyusa',
                    relationship: 'father',
                },
                {
                    id: 'f-001-3',
                    name: 'Martha Mwakyusa',
                    relationship: 'mother',
                },
                {
                    id: 'f-001-4',
                    name: 'David Mwakyusa',
                    relationship: 'brother',
                },
                {
                    id: 'f-001-5',
                    name: 'Lisa Mwakyusa',
                    relationship: 'sister',
                },
            ],
            joiningFeeId: 'jf-001',
            probationStartDate: isoOffset(-200),
            probationEndDate: isoOffset(-110),
            appliedAt: isoOffset(-205),
            approvedAt: isoOffset(-200),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: 'Founding member. Active contributor.',
        },
        // Member 2 — Eligible
        {
            id: 'm-002',
            userId: 'u-002',
            fullName: 'Bakari Shomari',
            email: 'bakari.shomari@example.com',
            phone: '+1 202-555-0110',
            country: 'USA',
            state: 'Virginia',
            city: 'Arlington',
            membershipNumber: 2,
            status: 'eligible',
            nextOfKin: {
                name: 'Neema Shomari',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-0111',
            },
            family: [
                {
                    id: 'f-002-1',
                    name: 'Neema Shomari',
                    relationship: 'spouse',
                },
                {
                    id: 'f-002-2',
                    name: 'Joseph Shomari',
                    relationship: 'father',
                },
            ],
            joiningFeeId: 'jf-002',
            probationStartDate: isoOffset(-195),
            probationEndDate: isoOffset(-105),
            appliedAt: isoOffset(-200),
            approvedAt: isoOffset(-195),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: '',
        },
        // Members 3-11 — Eligible (abbreviated records to keep file size reasonable)
        ...[3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, idx) => ({
            id: `m-00${n}`,
            userId: `u-00${n}`,
            fullName: [
                'Rehema Sumari',
                'Joseph Lukumay',
                'Anna Massawe',
                'Francis Mtui',
                'Zainab Hassan',
                'Emmanuel Komba',
                'Halima Rashid',
                'Oscar Lyimo',
                'Tatu Mushi',
            ][idx],
            email: `member${n}@example.com`,
            phone: `+1 202-555-0${20 + idx}`,
            country: 'USA',
            state: ['District of Columbia', 'Maryland', 'Virginia'][idx % 3],
            city: [
                'Washington',
                'Baltimore',
                'Alexandria',
                'Silver Spring',
                'Arlington',
            ][idx % 5],
            membershipNumber: n,
            status: 'eligible' as const,
            nextOfKin: {
                name: `Next of Kin ${n}`,
                relationship: 'Spouse',
                contactNumber: `+1 202-555-0${30 + idx}`,
            },
            family: [
                {
                    id: `f-00${n}-1`,
                    name: `Spouse ${n}`,
                    relationship: 'spouse' as const,
                },
                {
                    id: `f-00${n}-2`,
                    name: `Parent ${n}`,
                    relationship: 'mother' as const,
                },
            ],
            joiningFeeId: `jf-00${n}`,
            probationStartDate: isoOffset(-190 + idx * 5),
            probationEndDate: isoOffset(-100 + idx * 5),
            appliedAt: isoOffset(-195 + idx * 5),
            approvedAt: isoOffset(-190 + idx * 5),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: '',
        })),
        // Member 12 — Overdue (demo)
        {
            id: 'm-012',
            userId: 'u-overdue',
            fullName: 'Daniel Kimaro',
            email: 'overdue@snn.example',
            phone: '+1 202-555-0420',
            country: 'USA',
            state: 'District of Columbia',
            city: 'Washington',
            membershipNumber: 12,
            status: 'overdue_contribution',
            nextOfKin: {
                name: 'Mary Kimaro',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-0421',
            },
            family: [
                { id: 'f-012-1', name: 'Mary Kimaro', relationship: 'spouse' },
                { id: 'f-012-2', name: 'Grace Kimaro', relationship: 'child' },
            ],
            joiningFeeId: 'jf-012',
            probationStartDate: isoOffset(-150),
            probationEndDate: isoOffset(-60),
            appliedAt: isoOffset(-155),
            approvedAt: isoOffset(-150),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: 'Missed campaign C-006 contribution.',
        },
        // Members 13-28 — eligible (filler for stats consistency)
        ...[13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28].map(
            (n, idx) => ({
                id: `m-0${n}`,
                userId: `u-0${n}`,
                fullName: [
                    'Amani Mushi',
                    'Halima Said',
                    'Joseph Mwakalindile',
                    'Rukia Kigha',
                    'James Mwakikagile',
                    'Faraja Mbowe',
                    'Ester John',
                    'Salim Abdallah',
                    'Lulu Amani',
                    'Baraka Nyerere',
                    'Zawadi Mushi',
                    'Pendo Lyimo',
                    'Nuru Kimaro',
                    'Tumaini Mushi',
                    'Subira Hassan',
                    'Imani Komba',
                ][idx],
                email: `member${n}@example.com`,
                phone: `+1 202-555-0${50 + idx}`,
                country: 'USA',
                state: ['District of Columbia', 'Maryland', 'Virginia'][
                    idx % 3
                ],
                city: [
                    'Washington',
                    'Baltimore',
                    'Alexandria',
                    'Silver Spring',
                    'Arlington',
                ][idx % 5],
                membershipNumber: n,
                status: 'eligible' as const,
                nextOfKin: {
                    name: `Next of Kin ${n}`,
                    relationship: 'Spouse',
                    contactNumber: `+1 202-555-0${60 + idx}`,
                },
                family: [
                    {
                        id: `f-0${n}-1`,
                        name: `Spouse ${n}`,
                        relationship: 'spouse' as const,
                    },
                ],
                joiningFeeId: `jf-0${n}`,
                probationStartDate: isoOffset(-90 + idx * 3),
                probationEndDate: isoOffset(0 + idx * 3),
                appliedAt: isoOffset(-95 + idx * 3),
                approvedAt: isoOffset(-90 + idx * 3),
                removedAt: null,
                removalReason: null,
                reapplicationEligibleAt: null,
                rejectedAt: null,
                rejectionReason: null,
                adminNotes: '',
            }),
        ),
        // Member 29 — Removed (demo)
        {
            id: 'm-029',
            userId: 'u-removed',
            fullName: 'Sarah Kessy',
            email: 'removed@snn.example',
            phone: '+1 202-555-0700',
            country: 'USA',
            state: 'Maryland',
            city: 'Baltimore',
            membershipNumber: 29,
            status: 'removed',
            nextOfKin: {
                name: 'Ali Kessy',
                relationship: 'Brother',
                contactNumber: '+1 202-555-0701',
            },
            family: [
                { id: 'f-029-1', name: 'Ali Kessy', relationship: 'brother' },
            ],
            joiningFeeId: 'jf-029',
            probationStartDate: isoOffset(-280),
            probationEndDate: isoOffset(-190),
            appliedAt: isoOffset(-285),
            approvedAt: isoOffset(-280),
            removedAt: isoOffset(-30),
            removalReason:
                'Missed required contribution to campaign C-004 after multiple reminders.',
            reapplicationEligibleAt: isoOffset(60), // 60 days from now (still 60 days to wait)
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: 'Removed 30 days ago. Eligible to reapply in 60 days.',
        },
        // Members 30-36 — eligible/probation filler
        ...[30, 31, 32, 33, 34, 35, 36].map((n, idx) => ({
            id: `m-0${n}`,
            userId: `u-0${n}`,
            fullName: [
                'Neema Kessy',
                'Juma Mtui',
                'Asha Juma',
                'Baraka Mushi',
                'Tatu Hassan',
                'Emmanuel John',
                'Pendo Said',
            ][idx],
            email: `member${n}@example.com`,
            phone: `+1 202-555-0${70 + idx}`,
            country: 'USA',
            state: ['District of Columbia', 'Maryland', 'Virginia'][idx % 3],
            city: [
                'Washington',
                'Baltimore',
                'Alexandria',
                'Silver Spring',
                'Arlington',
            ][idx % 5],
            membershipNumber: n,
            status: (idx < 5 ? 'eligible' : 'probationary') as
                | 'eligible'
                | 'probationary',
            nextOfKin: {
                name: `Next of Kin ${n}`,
                relationship: 'Spouse',
                contactNumber: `+1 202-555-0${80 + idx}`,
            },
            family: [
                {
                    id: `f-0${n}-1`,
                    name: `Spouse ${n}`,
                    relationship: 'spouse' as const,
                },
            ],
            joiningFeeId: `jf-0${n}`,
            probationStartDate: isoOffset(-80 + idx * 10),
            probationEndDate: isoOffset(10 + idx * 10),
            appliedAt: isoOffset(-85 + idx * 10),
            approvedAt: isoOffset(-80 + idx * 10),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: '',
        })),
        // Member 37 — Rejected (demo)
        {
            id: 'm-037',
            userId: 'u-rejected',
            fullName: 'Peter Sumaye',
            email: 'rejected@snn.example',
            phone: '+1 202-555-0800',
            country: 'USA',
            state: 'Virginia',
            city: 'Alexandria',
            membershipNumber: null,
            status: 'rejected',
            nextOfKin: {
                name: 'Mary Sumaye',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-0801',
            },
            family: [
                { id: 'f-037-1', name: 'Mary Sumaye', relationship: 'spouse' },
            ],
            joiningFeeId: 'jf-037',
            probationStartDate: null,
            probationEndDate: null,
            appliedAt: isoOffset(-15),
            approvedAt: null,
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: isoOffset(-2),
            rejectionReason:
                'Application did not meet eligibility criteria at this time. Please contact SNN for clarification.',
            adminNotes: 'Rejected 2 days ago. Can reapply after 90 days.',
        },
        // Member 38 — Probationary (demo)
        {
            id: 'm-038',
            userId: 'u-probation',
            fullName: 'Joseph Malecela',
            email: 'probation@snn.example',
            phone: '+1 202-555-0900',
            country: 'USA',
            state: 'Maryland',
            city: 'Silver Spring',
            membershipNumber: 38,
            status: 'probationary',
            nextOfKin: {
                name: 'Anna Malecela',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-0901',
            },
            family: [
                {
                    id: 'f-038-1',
                    name: 'Anna Malecela',
                    relationship: 'spouse',
                },
                {
                    id: 'f-038-2',
                    name: 'Grace Malecela',
                    relationship: 'child',
                },
            ],
            joiningFeeId: 'jf-038',
            probationStartDate: isoOffset(-30),
            probationEndDate: isoOffset(60), // 60 days remaining
            appliedAt: isoOffset(-35),
            approvedAt: isoOffset(-30),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: 'On probation. 30 days completed, 60 days remaining.',
        },
        // Member 39 — Another probationary for stats
        {
            id: 'm-039',
            userId: 'u-039',
            fullName: 'Anna Mushi',
            email: 'member39@example.com',
            phone: '+1 202-555-0950',
            country: 'USA',
            state: 'District of Columbia',
            city: 'Washington',
            membershipNumber: 39,
            status: 'probationary',
            nextOfKin: {
                name: 'John Mushi',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-0951',
            },
            family: [
                { id: 'f-039-1', name: 'John Mushi', relationship: 'spouse' },
            ],
            joiningFeeId: 'jf-039',
            probationStartDate: isoOffset(-15),
            probationEndDate: isoOffset(75),
            appliedAt: isoOffset(-20),
            approvedAt: isoOffset(-15),
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: '',
        },
        // Member 40 — Pending applicant (demo)
        {
            id: 'm-040',
            userId: 'u-pending',
            fullName: 'Grace Mlay',
            email: 'pending@snn.example',
            phone: '+1 202-555-1000',
            country: 'USA',
            state: 'Virginia',
            city: 'Arlington',
            membershipNumber: null,
            status: 'pending_approval',
            nextOfKin: {
                name: 'David Mlay',
                relationship: 'Spouse',
                contactNumber: '+1 202-555-1001',
            },
            family: [
                { id: 'f-040-1', name: 'David Mlay', relationship: 'spouse' },
                { id: 'f-040-2', name: 'Esther Mlay', relationship: 'child' },
            ],
            joiningFeeId: 'jf-040',
            probationStartDate: null,
            probationEndDate: null,
            appliedAt: isoOffset(-3),
            approvedAt: null,
            removedAt: null,
            removalReason: null,
            reapplicationEligibleAt: null,
            rejectedAt: null,
            rejectionReason: null,
            adminNotes: 'New application. Awaiting review.',
        },
    ],
    joiningFees: [
        // Generate joining fee records for all members (most verified, some pending)
        {
            id: 'jf-001',
            memberId: 'm-001',
            amount: 20,
            status: 'verified',
            paymentReference: 'ZELLE-001',
            submittedAt: isoOffset(-202),
            verifiedAt: isoOffset(-200),
            verifiedBy: 'u-admin-1',
            rejectionReason: null,
            receiptId: 'r-001',
        },
        {
            id: 'jf-002',
            memberId: 'm-002',
            amount: 20,
            status: 'verified',
            paymentReference: 'ZELLE-002',
            submittedAt: isoOffset(-197),
            verifiedAt: isoOffset(-195),
            verifiedBy: 'u-admin-1',
            rejectionReason: null,
            receiptId: 'r-002',
        },
        ...[
            3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
            22, 23, 24, 25, 26, 27, 28,
        ].map((n) => ({
            id: `jf-00${n <= 9 ? n : n}`,
            memberId: n <= 9 ? `m-00${n}` : `m-0${n}`,
            amount: 20,
            status: 'verified' as const,
            paymentReference: `ZELLE-${String(n).padStart(3, '0')}`,
            submittedAt: isoOffset(-190 + n),
            verifiedAt: isoOffset(-188 + n),
            verifiedBy: 'u-admin-1',
            rejectionReason: null,
            receiptId: `r-00${n <= 9 ? n : n}`,
        })),
        {
            id: 'jf-029',
            memberId: 'm-029',
            amount: 20,
            status: 'verified',
            paymentReference: 'ZELLE-029',
            submittedAt: isoOffset(-282),
            verifiedAt: isoOffset(-280),
            verifiedBy: 'u-admin-2',
            rejectionReason: null,
            receiptId: 'r-029',
        },
        ...[30, 31, 32, 33, 34, 35, 36].map((n) => ({
            id: `jf-0${n}`,
            memberId: `m-0${n}`,
            amount: 20,
            status: 'verified' as const,
            paymentReference: `ZELLE-0${n}`,
            submittedAt: isoOffset(-80 + n - 30),
            verifiedAt: isoOffset(-78 + n - 30),
            verifiedBy: 'u-admin-1',
            rejectionReason: null,
            receiptId: `r-0${n}`,
        })),
        {
            id: 'jf-037',
            memberId: 'm-037',
            amount: 20,
            status: 'unpaid',
            paymentReference: null,
            submittedAt: null,
            verifiedAt: null,
            verifiedBy: null,
            rejectionReason: null,
            receiptId: null,
        },
        {
            id: 'jf-038',
            memberId: 'm-038',
            amount: 20,
            status: 'verified',
            paymentReference: 'ZELLE-038',
            submittedAt: isoOffset(-32),
            verifiedAt: isoOffset(-30),
            verifiedBy: 'u-admin-1',
            rejectionReason: null,
            receiptId: 'r-038',
        },
        {
            id: 'jf-039',
            memberId: 'm-039',
            amount: 20,
            status: 'verified',
            paymentReference: 'ZELLE-039',
            submittedAt: isoOffset(-17),
            verifiedAt: isoOffset(-15),
            verifiedBy: 'u-admin-2',
            rejectionReason: null,
            receiptId: 'r-039',
        },
        {
            id: 'jf-040',
            memberId: 'm-040',
            amount: 20,
            status: 'unpaid',
            paymentReference: null,
            submittedAt: null,
            verifiedAt: null,
            verifiedBy: null,
            rejectionReason: null,
            receiptId: null,
        },
    ],
    campaigns: [
        {
            id: 'c-001',
            title: 'Bereavement Support — Mwakyusa Family',
            claimId: 'cl-001',
            deceasedName: 'Robert Mwakyusa',
            publicDescription:
                'It is with deep sorrow that we announce the passing of Robert Mwakyusa, father of our member Asha Mwakyusa. The SNN community stands with the family during this difficult time. Members are invited to contribute to provide financial support to the bereaved family.',
            adminNotes:
                'Claim verified. Recipient: Asha Mwakyusa (next of kin).',
            announcementDate: dayOffset(-180),
            deadline: dayOffset(-173),
            requiredAmount: 20,
            expectedContributors: 30,
            status: 'completed',
            visibility: 'public',
            relatedAnnouncementId: 'a-001',
            createdAt: isoOffset(-180),
        },
        {
            id: 'c-002',
            title: 'Bereavement Support — Shomari Family',
            claimId: 'cl-002',
            deceasedName: 'Joseph Shomari',
            publicDescription:
                'We mourn the loss of Joseph Shomari, father of our member Bakari Shomari. May the family find comfort in the love and support of our community.',
            adminNotes: 'Verified claim. Funds distributed.',
            announcementDate: dayOffset(-120),
            deadline: dayOffset(-113),
            requiredAmount: 20,
            expectedContributors: 32,
            status: 'completed',
            visibility: 'public',
            relatedAnnouncementId: 'a-002',
            createdAt: isoOffset(-120),
        },
        {
            id: 'c-003',
            title: 'Bereavement Support — Massawe Family',
            claimId: null,
            deceasedName: 'Anna Massawe Sr.',
            publicDescription:
                'With heavy hearts, we announce the passing of Anna Massawe Sr., mother of our member Anna Massawe. We stand together as a community to support the family.',
            adminNotes: 'Completed campaign.',
            announcementDate: dayOffset(-90),
            deadline: dayOffset(-83),
            requiredAmount: 20,
            expectedContributors: 33,
            status: 'completed',
            visibility: 'public',
            relatedAnnouncementId: 'a-003',
            createdAt: isoOffset(-90),
        },
        {
            id: 'c-004',
            title: 'Bereavement Support — Lukumay Family',
            claimId: null,
            deceasedName: 'Joseph Lukumay Sr.',
            publicDescription:
                'We announce with sorrow the passing of Joseph Lukumay Sr., father of our member Joseph Lukumay. The community stands with the family.',
            adminNotes:
                'Completed campaign. Member m-029 removed for non-contribution.',
            announcementDate: dayOffset(-45),
            deadline: dayOffset(-38),
            requiredAmount: 20,
            expectedContributors: 35,
            status: 'completed',
            visibility: 'public',
            relatedAnnouncementId: 'a-004',
            createdAt: isoOffset(-45),
        },
        {
            id: 'c-005',
            title: 'Bereavement Support — Hassan Family',
            claimId: null,
            deceasedName: 'Hassan Sr.',
            publicDescription:
                'We announce with deep sadness the passing of Hassan Sr., father of our member Zainab Hassan. The community extends its heartfelt condolences.',
            adminNotes: 'Completed campaign.',
            announcementDate: dayOffset(-30),
            deadline: dayOffset(-23),
            requiredAmount: 20,
            expectedContributors: 36,
            status: 'completed',
            visibility: 'public',
            relatedAnnouncementId: 'a-005',
            createdAt: isoOffset(-30),
        },
        // Active campaigns
        {
            id: 'c-006',
            title: 'Bereavement Support — Kimaro Family',
            claimId: 'cl-003',
            deceasedName: 'Grace Kimaro',
            publicDescription:
                'It is with profound sadness that we announce the passing of Grace Kimaro, daughter of our member Daniel Kimaro. We ask members to contribute and stand with the family during this difficult time.',
            adminNotes: 'Active campaign. Deadline approaching.',
            announcementDate: dayOffset(-3),
            deadline: dayOffset(4),
            requiredAmount: 20,
            expectedContributors: 37,
            status: 'active',
            visibility: 'public',
            relatedAnnouncementId: 'a-006',
            createdAt: isoOffset(-3),
        },
        {
            id: 'c-007',
            title: 'Bereavement Support — Mtui Family',
            claimId: null,
            deceasedName: 'Juma Mtui Sr.',
            publicDescription:
                'We mourn the loss of Juma Mtui Sr., father of our member Juma Mtui. May the family find peace and support in our community.',
            adminNotes: 'Active campaign.',
            announcementDate: dayOffset(-1),
            deadline: dayOffset(6),
            requiredAmount: 20,
            expectedContributors: 37,
            status: 'active',
            visibility: 'public',
            relatedAnnouncementId: null,
            createdAt: isoOffset(-1),
        },
        {
            id: 'c-008',
            title: 'Bereavement Support — John Family',
            claimId: null,
            deceasedName: 'Ester John',
            publicDescription:
                'With heavy hearts we announce the passing of Ester John, sister of our member Ester John. We extend our deepest condolences.',
            adminNotes: 'Draft — pending publication.',
            announcementDate: dayOffset(0),
            deadline: dayOffset(7),
            requiredAmount: 20,
            expectedContributors: 37,
            status: 'draft',
            visibility: 'members_only',
            relatedAnnouncementId: null,
            createdAt: isoOffset(0),
        },
    ],
    contributions: (() => {
        const contributions: any[] = [];
        let contributionId = 1;
        let receiptCounter = 100;

        // For each completed campaign, generate paid contributions for most members
        const completedCampaigns = [
            'c-001',
            'c-002',
            'c-003',
            'c-004',
            'c-005',
        ];
        completedCampaigns.forEach((cid, cIdx) => {
            const eligibleMembers = Array.from(
                { length: 28 },
                (_, i) => i + 1,
            ).map((n) => `m-00${n <= 9 ? n : n}`);
            eligibleMembers.forEach((mid, idx) => {
                const isOverdueMember = mid === 'm-012' && cid === 'c-004';
                const isRemovedMember = mid === 'm-029' && cid === 'c-004';

                if (isOverdueMember) {
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'overdue',
                        paymentReference: null,
                        submittedAt: null,
                        verifiedAt: null,
                        verifiedBy: null,
                        rejectionReason: null,
                        receiptId: null,
                    });
                } else if (isRemovedMember) {
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'overdue',
                        paymentReference: null,
                        submittedAt: null,
                        verifiedAt: null,
                        verifiedBy: null,
                        rejectionReason: null,
                        receiptId: null,
                    });
                } else {
                    const refNum = String(receiptCounter++).padStart(4, '0');
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'paid',
                        paymentReference: `ZELLE-C${cIdx + 1}-${mid}`,
                        submittedAt: isoOffset(-180 + cIdx * 60 + idx),
                        verifiedAt: isoOffset(-178 + cIdx * 60 + idx),
                        verifiedBy: cIdx % 2 === 0 ? 'u-admin-1' : 'u-admin-2',
                        rejectionReason: null,
                        receiptId: `r-${refNum}`,
                    });
                }
            });
        });

        // For active campaigns (c-006, c-007), generate mostly unpaid with some paid and one overdue
        ['c-006', 'c-007'].forEach((cid, cIdx) => {
            const membersList = Array.from({ length: 28 }, (_, i) => i + 1).map(
                (n) => `m-00${n <= 9 ? n : n}`,
            );
            membersList.forEach((mid, idx) => {
                // Daniel Kimaro (m-012) overdue on c-006
                if (mid === 'm-012' && cid === 'c-006') {
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'overdue',
                        paymentReference: null,
                        submittedAt: null,
                        verifiedAt: null,
                        verifiedBy: null,
                        rejectionReason: null,
                        receiptId: null,
                    });
                } else if (idx % 3 === 0 && cIdx === 0) {
                    // Some members already paid
                    const refNum = String(receiptCounter++).padStart(4, '0');
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'paid',
                        paymentReference: `ZELLE-ACTIVE-${mid}`,
                        submittedAt: isoOffset(-2),
                        verifiedAt: isoOffset(-1),
                        verifiedBy: 'u-admin-1',
                        rejectionReason: null,
                        receiptId: `r-${refNum}`,
                    });
                } else if (idx % 5 === 0 && cIdx === 0) {
                    // Some submitted, pending verification
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'submitted_for_verification',
                        paymentReference: `PENDING-${mid}`,
                        submittedAt: isoOffset(-1),
                        verifiedAt: null,
                        verifiedBy: null,
                        rejectionReason: null,
                        receiptId: null,
                    });
                } else {
                    // Most are unpaid
                    contributions.push({
                        id: `ct-${String(contributionId++).padStart(4, '0')}`,
                        campaignId: cid,
                        memberId: mid,
                        requiredAmount: 20,
                        status: 'unpaid',
                        paymentReference: null,
                        submittedAt: null,
                        verifiedAt: null,
                        verifiedBy: null,
                        rejectionReason: null,
                        receiptId: null,
                    });
                }
            });
        });

        return contributions;
    })(),
    receipts: (() => {
        const receipts: any[] = [];
        let receiptNum = 1;

        // Generate receipts for all paid contributions and verified joining fees
        // Joining fee receipts
        for (let i = 1; i <= 39; i++) {
            if (i === 37) {
                continue;
            } // rejected applicant didn't pay

            const mid = i <= 9 ? `m-00${i}` : `m-0${i}`;
            receipts.push({
                id: `r-${String(receiptNum).padStart(3, '0')}`,
                receiptNumber: `SNN-JF-${String(receiptNum).padStart(4, '0')}`,
                memberId: mid,
                type: 'joining_fee',
                referenceId: `jf-${i <= 9 ? `00${i}` : `0${i}`}`,
                amount: 20,
                paymentMethod: 'Zelle' as const,
                paymentReference: `ZELLE-${String(i).padStart(3, '0')}`,
                paymentDate: isoOffset(-200 + i),
                verificationDate: isoOffset(-198 + i),
                verifiedBy: i % 2 === 0 ? 'u-admin-1' : 'u-admin-2',
                createdAt: isoOffset(-198 + i),
            });
            receiptNum++;
        }

        // Campaign contribution receipts
        let campaignReceiptCounter = 100;

        for (let i = 100; i < 200; i++) {
            const num = String(i).padStart(3, '0');
            const cid = [
                'c-001',
                'c-002',
                'c-003',
                'c-004',
                'c-005',
                'c-006',
                'c-007',
            ][Math.floor((i - 100) / 15)];

            if (!cid) {
                continue;
            }

            const memberIdx = ((i - 100) % 28) + 1;
            const mid = memberIdx <= 9 ? `m-00${memberIdx}` : `m-0${memberIdx}`;
            receipts.push({
                id: `r-${num}`,
                receiptNumber: `SNN-CT-${String(campaignReceiptCounter).padStart(4, '0')}`,
                memberId: mid,
                type: 'campaign_contribution',
                referenceId: `ct-${String(i).padStart(4, '0')}`,
                campaignId: cid,
                amount: 20,
                paymentMethod: 'Zelle' as const,
                paymentReference: `ZELLE-C${cid.slice(-1)}-${mid}`,
                paymentDate: isoOffset(-180 + Math.floor((i - 100) / 15) * 60),
                verificationDate: isoOffset(
                    -178 + Math.floor((i - 100) / 15) * 60,
                ),
                verifiedBy:
                    Math.floor((i - 100) / 15) % 2 === 0
                        ? 'u-admin-1'
                        : 'u-admin-2',
                createdAt: isoOffset(-178 + Math.floor((i - 100) / 15) * 60),
            });
            campaignReceiptCounter++;
        }

        return receipts;
    })(),
    claims: [
        {
            id: 'cl-001',
            claimReference: 'SNN-CL-001',
            memberId: 'm-001',
            deceasedName: 'Robert Mwakyusa',
            relationship: 'father',
            dateOfDeath: dayOffset(-185),
            description:
                'Father of member Asha Mwakyusa passed away peacefully at home.',
            nextOfKinName: 'Asha Mwakyusa',
            nextOfKinContact: '+1 202-555-0101',
            supportingDocuments: [
                {
                    name: 'death_certificate.pdf',
                    type: 'PDF',
                    uploadedAt: isoOffset(-182),
                },
            ],
            status: 'campaign_created',
            adminNotes: 'Approved. Campaign C-001 created and completed.',
            submittedAt: isoOffset(-182),
            relatedCampaignId: 'c-001',
            timeline: [
                {
                    date: isoOffset(-182),
                    event: 'Claim submitted by member',
                    actor: 'Asha Mwakyusa',
                },
                {
                    date: isoOffset(-181),
                    event: 'Claim under review',
                    actor: 'Admin: Khadija Gibson-White',
                },
                {
                    date: isoOffset(-180),
                    event: 'Claim approved',
                    actor: 'Admin: Khadija Gibson-White',
                },
                {
                    date: isoOffset(-180),
                    event: 'Campaign C-001 created',
                    actor: 'Admin: Khadija Gibson-White',
                },
            ],
        },
        {
            id: 'cl-002',
            claimReference: 'SNN-CL-002',
            memberId: 'm-002',
            deceasedName: 'Joseph Shomari',
            relationship: 'father',
            dateOfDeath: dayOffset(-125),
            description:
                'Father of member Bakari Shomari passed away after a brief illness.',
            nextOfKinName: 'Bakari Shomari',
            nextOfKinContact: '+1 202-555-0110',
            supportingDocuments: [
                {
                    name: 'death_certificate.pdf',
                    type: 'PDF',
                    uploadedAt: isoOffset(-122),
                },
            ],
            status: 'campaign_created',
            adminNotes: 'Approved. Campaign C-002 completed.',
            submittedAt: isoOffset(-122),
            relatedCampaignId: 'c-002',
            timeline: [
                {
                    date: isoOffset(-122),
                    event: 'Claim submitted',
                    actor: 'Bakari Shomari',
                },
                {
                    date: isoOffset(-120),
                    event: 'Claim approved',
                    actor: 'Admin: Omby Nyongole',
                },
            ],
        },
        {
            id: 'cl-003',
            claimReference: 'SNN-CL-003',
            memberId: 'm-012',
            deceasedName: 'Grace Kimaro',
            relationship: 'child',
            dateOfDeath: dayOffset(-5),
            description:
                'Daughter of member Daniel Kimaro passed away suddenly. Family requests community support.',
            nextOfKinName: 'Daniel Kimaro',
            nextOfKinContact: '+1 202-555-0420',
            supportingDocuments: [
                {
                    name: 'death_certificate.pdf',
                    type: 'PDF',
                    uploadedAt: isoOffset(-4),
                },
            ],
            status: 'campaign_created',
            adminNotes: 'Approved. Active campaign C-006 in progress.',
            submittedAt: isoOffset(-4),
            relatedCampaignId: 'c-006',
            timeline: [
                {
                    date: isoOffset(-4),
                    event: 'Claim submitted',
                    actor: 'Daniel Kimaro',
                },
                {
                    date: isoOffset(-3),
                    event: 'Claim approved',
                    actor: 'Admin: Khadija Gibson-White',
                },
                {
                    date: isoOffset(-3),
                    event: 'Campaign C-006 created',
                    actor: 'Admin: Khadija Gibson-White',
                },
            ],
        },
        {
            id: 'cl-004',
            claimReference: 'SNN-CL-004',
            memberId: 'm-005',
            deceasedName: 'Anna Massawe Sr.',
            relationship: 'mother',
            dateOfDeath: dayOffset(-95),
            description:
                'Mother of member Anna Massawe passed away peacefully.',
            nextOfKinName: 'Anna Massawe',
            nextOfKinContact: '+1 202-555-0122',
            supportingDocuments: [
                {
                    name: 'death_certificate.pdf',
                    type: 'PDF',
                    uploadedAt: isoOffset(-92),
                },
            ],
            status: 'approved',
            adminNotes: 'Approved. Campaign pending creation.',
            submittedAt: isoOffset(-92),
            relatedCampaignId: null,
            timeline: [
                {
                    date: isoOffset(-92),
                    event: 'Claim submitted',
                    actor: 'Anna Massawe',
                },
                {
                    date: isoOffset(-90),
                    event: 'Claim under review',
                    actor: 'Admin: Omby Nyongole',
                },
                {
                    date: isoOffset(-89),
                    event: 'Claim approved',
                    actor: 'Admin: Omby Nyongole',
                },
            ],
        },
        {
            id: 'cl-005',
            claimReference: 'SNN-CL-005',
            memberId: 'm-008',
            deceasedName: 'Pending Review Subject',
            relationship: 'brother',
            dateOfDeath: dayOffset(-1),
            description:
                'Brother of member Emmanuel Komba. Awaiting supporting documentation.',
            nextOfKinName: 'Emmanuel Komba',
            nextOfKinContact: '+1 202-555-0127',
            supportingDocuments: [],
            status: 'additional_info_required',
            adminNotes: 'Additional documentation requested from member.',
            submittedAt: isoOffset(-1),
            relatedCampaignId: null,
            timeline: [
                {
                    date: isoOffset(-1),
                    event: 'Claim submitted',
                    actor: 'Emmanuel Komba',
                },
                {
                    date: isoOffset(0),
                    event: 'Additional information required',
                    actor: 'Admin: Khadija Gibson-White',
                },
            ],
        },
    ],
    distributions: [
        {
            id: 'fd-001',
            campaignId: 'c-001',
            recipientName: 'Asha Mwakyusa',
            recipientRelationship: 'Daughter of deceased',
            totalExpected: 600,
            totalCollected: 580,
            verifiedContributions: 29,
            administrativeFee: 29,
            distributionAmount: 551,
            distributedAmount: 551,
            remainingBalance: 0,
            distributionDate: isoOffset(-170),
            paymentReference: 'DIST-001',
            adminNotes: 'Distributed to next of kin. Admin fee deducted.',
            status: 'reconciled',
        },
        {
            id: 'fd-002',
            campaignId: 'c-002',
            recipientName: 'Bakari Shomari',
            recipientRelationship: 'Son of deceased',
            totalExpected: 640,
            totalCollected: 640,
            verifiedContributions: 32,
            administrativeFee: 32,
            distributionAmount: 608,
            distributedAmount: 608,
            remainingBalance: 0,
            distributionDate: isoOffset(-110),
            paymentReference: 'DIST-002',
            adminNotes: 'Distributed and reconciled.',
            status: 'reconciled',
        },
        {
            id: 'fd-003',
            campaignId: 'c-003',
            recipientName: 'Anna Massawe',
            recipientRelationship: 'Daughter of deceased',
            totalExpected: 660,
            totalCollected: 660,
            verifiedContributions: 33,
            administrativeFee: 33,
            distributionAmount: 627,
            distributedAmount: 627,
            remainingBalance: 0,
            distributionDate: isoOffset(-80),
            paymentReference: 'DIST-003',
            adminNotes: 'Distributed.',
            status: 'reconciled',
        },
        {
            id: 'fd-004',
            campaignId: 'c-006',
            recipientName: 'Daniel Kimaro',
            recipientRelationship: 'Father of deceased',
            totalExpected: 740,
            totalCollected: 200,
            verifiedContributions: 10,
            administrativeFee: 10,
            distributionAmount: 190,
            distributedAmount: 0,
            remainingBalance: 190,
            distributionDate: null,
            paymentReference: null,
            adminNotes: 'Active campaign. Pending collection completion.',
            status: 'pending',
        },
    ],
    announcements: [
        {
            id: 'a-001',
            title: 'In Loving Memory — Robert Mwakyusa',
            deceasedName: 'Robert Mwakyusa',
            dateOfDeath: dayOffset(-185),
            description:
                'It is with deep sorrow that we announce the passing of Robert Mwakyusa, father of our member Asha Mwakyusa. Robert was a beloved father, grandfather, and friend to many in our community. His kindness and wisdom will be deeply missed. The SNN community extends its heartfelt condolences to the Mwakyusa family. May he rest in peace.',
            relatedCampaignId: 'c-001',
            publicationDate: dayOffset(-180),
            status: 'published',
        },
        {
            id: 'a-002',
            title: 'In Loving Memory — Joseph Shomari',
            deceasedName: 'Joseph Shomari',
            dateOfDeath: dayOffset(-125),
            description:
                'We announce with heavy hearts the passing of Joseph Shomari, father of our member Bakari Shomari. Joseph was a pillar of his family and a respected elder. Our community mourns alongside the Shomari family during this difficult time.',
            relatedCampaignId: 'c-002',
            publicationDate: dayOffset(-120),
            status: 'published',
        },
        {
            id: 'a-003',
            title: 'In Loving Memory — Anna Massawe Sr.',
            deceasedName: 'Anna Massawe Sr.',
            dateOfDeath: dayOffset(-95),
            description:
                'It is with profound sadness that we announce the passing of Anna Massawe Sr., mother of our member Anna Massawe. Anna Sr. was a loving mother and grandmother whose warmth touched everyone she met. The community extends its condolences to the Massawe family.',
            relatedCampaignId: 'c-003',
            publicationDate: dayOffset(-90),
            status: 'published',
        },
        {
            id: 'a-004',
            title: 'In Loving Memory — Joseph Lukumay Sr.',
            deceasedName: 'Joseph Lukumay Sr.',
            dateOfDeath: dayOffset(-50),
            description:
                'We announce with sorrow the passing of Joseph Lukumay Sr., father of our member Joseph Lukumay. Joseph Sr. was a hardworking father who provided for his family with dedication. Our community stands with the Lukumay family.',
            relatedCampaignId: 'c-004',
            publicationDate: dayOffset(-45),
            status: 'published',
        },
        {
            id: 'a-005',
            title: 'In Loving Memory — Hassan Sr.',
            deceasedName: 'Hassan Sr.',
            dateOfDeath: dayOffset(-35),
            description:
                'With deep sadness, we announce the passing of Hassan Sr., father of our member Zainab Hassan. Hassan Sr. was a kind and gentle man who will be remembered for his generosity. The community extends its condolences to the Hassan family.',
            relatedCampaignId: 'c-005',
            publicationDate: dayOffset(-30),
            status: 'published',
        },
        {
            id: 'a-006',
            title: 'In Loving Memory — Grace Kimaro',
            deceasedName: 'Grace Kimaro',
            dateOfDeath: dayOffset(-5),
            description:
                'It is with profound sadness that we announce the passing of Grace Kimaro, daughter of our member Daniel Kimaro. Grace was a bright and loving young woman whose smile brought joy to all who knew her. Her untimely passing has deeply affected our community. The SNN family stands with the Kimaro family during this incredibly difficult time. May she rest in eternal peace.',
            relatedCampaignId: 'c-006',
            publicationDate: dayOffset(-3),
            status: 'published',
        },
    ],
    testimonials: [
        {
            id: 't-001',
            memberId: 'm-001',
            authorName: 'Asha Mwakyusa',
            content:
                "When my father passed away, I didn't know where to turn. Sisi Ni Ndugu wrapped their arms around my family. The financial support was meaningful, but the love and solidarity meant even more. I am proud to be part of this community.",
            submittedAt: isoOffset(-170),
            status: 'approved',
            adminNotes: '',
        },
        {
            id: 't-002',
            memberId: 'm-002',
            authorName: 'Bakari Shomari',
            content:
                'SNN was there for my family when we lost our father. The compassion and support we received reminded us that we are never alone. This is what community means.',
            submittedAt: isoOffset(-110),
            status: 'approved',
            adminNotes: '',
        },
        {
            id: 't-003',
            memberId: 'm-005',
            authorName: 'Anna Massawe',
            content:
                'Losing my mother was the hardest moment of my life. SNN members showed up — with words, with presence, with support. I am forever grateful for this community.',
            submittedAt: isoOffset(-80),
            status: 'approved',
            adminNotes: '',
        },
        {
            id: 't-004',
            memberId: 'm-007',
            authorName: 'Emmanuel Komba',
            content:
                'Being part of SNN means being part of a family that shows up. Whether giving or receiving, we stand together. Umoja wetu ndio udugu wetu.',
            submittedAt: isoOffset(-60),
            status: 'approved',
            adminNotes: '',
        },
        {
            id: 't-005',
            memberId: 'm-012',
            authorName: 'Daniel Kimaro',
            content:
                'The support SNN has shown my family during our loss is beyond words. Thank you to every member who has reached out and contributed.',
            submittedAt: isoOffset(-2),
            status: 'pending_review',
            adminNotes: 'Awaiting moderation.',
        },
        {
            id: 't-006',
            memberId: 'm-009',
            authorName: 'Oscar Lyimo',
            content:
                'SNN has given me a way to honor our community. Every contribution is a small act of love.',
            submittedAt: isoOffset(-30),
            status: 'approved',
            adminNotes: '',
        },
        {
            id: 't-007',
            memberId: 'm-014',
            authorName: 'Halima Said',
            content:
                'I joined SNN hoping to help others. I never imagined I would also receive help. This is the true meaning of family.',
            submittedAt: isoOffset(-20),
            status: 'approved',
            adminNotes: '',
        },
        {
            id: 't-008',
            memberId: 'm-020',
            authorName: 'Baraka Nyerere',
            content:
                'Proud to be part of SNN. The transparency and compassion of this community is rare and beautiful.',
            submittedAt: isoOffset(-5),
            status: 'pending_review',
            adminNotes: '',
        },
    ],
    notifications: [
        {
            id: 'n-001',
            userId: 'u-member-1',
            type: 'new_campaign',
            title: 'New Campaign',
            message:
                'A new bereavement campaign has been announced: Bereavement Support — Kimaro Family.',
            read: false,
            createdAt: isoOffset(-3),
            link: '/member/campaigns/c-006',
        },
        {
            id: 'n-002',
            userId: 'u-member-1',
            type: 'new_announcement',
            title: 'New Announcement',
            message: 'A new death announcement has been published.',
            read: false,
            createdAt: isoOffset(-3),
            link: '/member/announcements/a-006',
        },
        {
            id: 'n-003',
            userId: 'u-member-1',
            type: 'payment_verification',
            title: 'Payment Verified',
            message:
                'Your contribution to campaign C-005 has been verified. Receipt available.',
            read: true,
            createdAt: isoOffset(-25),
            link: '/member/receipts',
        },
        {
            id: 'n-004',
            userId: 'u-probation',
            type: 'probation_progress',
            title: 'Probation Update',
            message:
                'You have completed 30 days of your 90-day probationary period.',
            read: false,
            createdAt: isoOffset(-1),
        },
        {
            id: 'n-005',
            userId: 'u-probation',
            type: 'joining_fee_verification',
            title: 'Joining Fee Verified',
            message: 'Your $20 joining fee has been verified. Thank you.',
            read: true,
            createdAt: isoOffset(-30),
            link: '/member/joining-fee',
        },
        {
            id: 'n-006',
            userId: 'u-overdue',
            type: 'overdue_contribution',
            title: 'Overdue Contribution',
            message:
                'Your contribution to campaign C-006 is overdue. Please submit payment immediately.',
            read: false,
            createdAt: isoOffset(-1),
            link: '/member/outstanding',
        },
        {
            id: 'n-007',
            userId: 'u-pending',
            type: 'application_submitted',
            title: 'Application Received',
            message:
                'Your membership application has been received and is under review.',
            read: false,
            createdAt: isoOffset(-3),
            link: '/member/dashboard',
        },
        {
            id: 'n-008',
            userId: 'u-removed',
            type: 'membership_status_change',
            title: 'Membership Update',
            message:
                'Your membership has been removed. You will be eligible to reapply in 90 days.',
            read: true,
            createdAt: isoOffset(-30),
        },
        {
            id: 'n-009',
            userId: 'u-rejected',
            type: 'application_rejected',
            title: 'Application Update',
            message:
                'Your membership application was not approved at this time. Please see your dashboard for details.',
            read: false,
            createdAt: isoOffset(-2),
            link: '/member/dashboard',
        },
        {
            id: 'n-010',
            userId: 'u-admin-1',
            type: 'application_submitted',
            title: 'New Application',
            message:
                'A new membership application from Grace Mlay is awaiting review.',
            read: false,
            createdAt: isoOffset(-3),
            link: '/admin/applications/m-040',
        },
        {
            id: 'n-011',
            userId: 'u-admin-1',
            type: 'payment_verification',
            title: 'Pending Verification',
            message: 'There are 6 contribution payments awaiting verification.',
            read: false,
            createdAt: isoOffset(-1),
            link: '/admin/payment-verification',
        },
        {
            id: 'n-012',
            userId: 'u-admin-1',
            type: 'claim_status_update',
            title: 'New Claim',
            message:
                'A new bereavement claim from Emmanuel Komba requires review.',
            read: false,
            createdAt: isoOffset(-1),
            link: '/admin/claims/cl-005',
        },
        {
            id: 'n-013',
            userId: 'u-admin-2',
            type: 'deadline_approaching',
            title: 'Deadline Approaching',
            message:
                'Campaign C-006 deadline is in 4 days. 27 members have not yet contributed.',
            read: false,
            createdAt: isoOffset(-1),
            link: '/admin/campaigns/c-006',
        },
        {
            id: 'n-014',
            userId: 'u-admin-2',
            type: 'overdue_contribution',
            title: 'Overdue Contribution',
            message:
                'Daniel Kimaro has an overdue contribution on campaign C-006.',
            read: true,
            createdAt: isoOffset(-1),
            link: '/admin/outstanding',
        },
        {
            id: 'n-015',
            userId: 'u-admin-1',
            type: 'new_announcement',
            title: 'Announcement Published',
            message:
                "Announcement 'In Loving Memory — Grace Kimaro' has been published.",
            read: true,
            createdAt: isoOffset(-3),
            link: '/admin/announcements',
        },
    ],
    contactMessages: [
        {
            id: 'cm-001',
            name: 'Mariam Juma',
            email: 'mariam.juma@example.com',
            phone: '+1 202-555-2001',
            subject: 'Membership Inquiry',
            message:
                'Hello, I am interested in joining SNN. Could you provide more information about the membership process and requirements?',
            submittedAt: isoOffset(-5),
            read: false,
            adminReply: null,
        },
        {
            id: 'cm-002',
            name: 'Hassan Ali',
            email: 'hassan.ali@example.com',
            phone: '+1 202-555-2002',
            subject: 'Question about contributions',
            message:
                'I would like to know how the contribution amounts are determined for each campaign.',
            submittedAt: isoOffset(-7),
            read: true,
            adminReply:
                'Contribution amounts are set by administrators per campaign, typically $20 per member.',
        },
        {
            id: 'cm-003',
            name: 'Neema Peter',
            email: 'neema.peter@example.com',
            phone: '+1 202-555-2003',
            subject: 'Reapplication',
            message: 'I was previously a member. Am I eligible to reapply?',
            submittedAt: isoOffset(-2),
            read: false,
            adminReply: null,
        },
        {
            id: 'cm-004',
            name: 'Joseph Komba',
            email: 'joseph.komba@example.com',
            phone: '+1 202-555-2004',
            subject: 'Bereavement support',
            message:
                'Thank you for the support you provided to my family. I want to express my gratitude.',
            submittedAt: isoOffset(-10),
            read: true,
            adminReply:
                'Thank you for your kind words. We are here for our community.',
        },
        {
            id: 'cm-005',
            name: 'Asha Mwita',
            email: 'asha.mwita@example.com',
            phone: '+1 202-555-2005',
            subject: 'Volunteering',
            message: 'I would like to volunteer with SNN. How can I help?',
            submittedAt: isoOffset(-1),
            read: false,
            adminReply: null,
        },
    ],
    adminActivities: [
        {
            id: 'aa-001',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Approved membership application',
            target: 'Joseph Malecela (m-038)',
            timestamp: isoOffset(-30),
        },
        {
            id: 'aa-002',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Verified joining fee payment',
            target: 'Joseph Malecela',
            timestamp: isoOffset(-30),
        },
        {
            id: 'aa-003',
            adminId: 'u-admin-2',
            adminName: 'Omby Nyongole',
            action: 'Created campaign',
            target: 'C-005 Hassan Family',
            timestamp: isoOffset(-30),
        },
        {
            id: 'aa-004',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Approved claim',
            target: 'SNN-CL-003 Kimaro',
            timestamp: isoOffset(-3),
        },
        {
            id: 'aa-005',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Created campaign',
            target: 'C-006 Kimaro Family',
            timestamp: isoOffset(-3),
        },
        {
            id: 'aa-006',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Published announcement',
            target: 'A-006 Grace Kimaro',
            timestamp: isoOffset(-3),
        },
        {
            id: 'aa-007',
            adminId: 'u-admin-2',
            adminName: 'Omby Nyongole',
            action: 'Rejected application',
            target: 'Peter Sumaye (m-037)',
            timestamp: isoOffset(-2),
        },
        {
            id: 'aa-008',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Verified contribution',
            target: '5 payments for C-005',
            timestamp: isoOffset(-25),
        },
        {
            id: 'aa-009',
            adminId: 'u-admin-2',
            adminName: 'Omby Nyongole',
            action: 'Recorded fund distribution',
            target: 'FD-003 Massawe Family',
            timestamp: isoOffset(-80),
        },
        {
            id: 'aa-010',
            adminId: 'u-admin-1',
            adminName: 'Khadija Gibson-White',
            action: 'Removed member',
            target: 'Sarah Kessy (m-029)',
            timestamp: isoOffset(-30),
        },
    ],
    emailLogs: [
        {
            id: 'el-001',
            to: 'member@snn.example',
            recipientName: 'Asha Mwakyusa',
            subject: 'New Campaign: Bereavement Support — Kimaro Family',
            body: 'Dear Asha, a new bereavement campaign has been announced...',
            template: 'new_campaign_announcement',
            sentAt: isoOffset(-3),
            status: 'simulated_sent',
        },
        {
            id: 'el-002',
            to: 'probation@snn.example',
            recipientName: 'Joseph Malecela',
            subject: 'Joining Fee Verified',
            body: 'Dear Joseph, your $20 joining fee has been verified...',
            template: 'payment_verification',
            sentAt: isoOffset(-30),
            status: 'simulated_sent',
        },
        {
            id: 'el-003',
            to: 'overdue@snn.example',
            recipientName: 'Daniel Kimaro',
            subject: 'Overdue Contribution Reminder',
            body: 'Dear Daniel, your contribution to campaign C-006 is overdue...',
            template: 'overdue_reminder',
            sentAt: isoOffset(-1),
            status: 'simulated_sent',
        },
        {
            id: 'el-004',
            to: 'pending@snn.example',
            recipientName: 'Grace Mlay',
            subject: 'Application Received',
            body: 'Dear Grace, your membership application has been received...',
            template: 'registration_confirmation',
            sentAt: isoOffset(-3),
            status: 'simulated_sent',
        },
        {
            id: 'el-005',
            to: 'rejected@snn.example',
            recipientName: 'Peter Sumaye',
            subject: 'Application Update',
            body: 'Dear Peter, thank you for your interest in SNN...',
            template: 'application_rejection',
            sentAt: isoOffset(-2),
            status: 'simulated_sent',
        },
    ],
};
