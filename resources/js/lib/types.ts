import type { FamilyChange } from '@/components/family-change-list';
// SNN — Type definitions

export type Role = 'admin' | 'member';

export type MembershipStatus =
    | 'pending_approval'
    | 'approved'
    | 'rejected'
    | 'suspended'
    | 'removed'
    | 'terminated';

export type EligibilityStatus =
    | 'none'
    | 'probationary'
    | 'eligible'
    | 'not_eligible';

/** Composite display status used by older UI surfaces (eligibility preferred when set). */
export type DisplayMembershipStatus =
    | MembershipStatus
    | EligibilityStatus
    | 'overdue_contribution';

export type JoiningFeeStatus =
    | 'unpaid'
    | 'submitted'
    | 'submitted_for_verification'
    | 'verified'
    | 'rejected'
    | 'exempt';

export type ContributionStatus =
    | 'unpaid'
    | 'submitted_for_verification'
    | 'paid'
    | 'rejected'
    | 'overdue';

export type ClaimStatus =
    | 'draft'
    | 'submitted'
    | 'under_review'
    | 'additional_info_required'
    | 'approved'
    | 'rejected'
    | 'campaign_created';

export type DistributionStatus =
    | 'pending'
    | 'ready_for_distribution'
    | 'distributed'
    | 'reconciled';

export type CampaignStatus = 'draft' | 'active' | 'completed' | 'archived';

export type AnnouncementStatus = 'draft' | 'published' | 'archived';

export type TestimonialStatus =
    | 'pending_review'
    | 'approved'
    | 'rejected'
    | 'hidden';

export type Relationship =
    | 'spouse'
    | 'child'
    | 'brother'
    | 'sister'
    | 'mother'
    | 'father'
    | 'self';

export interface User {
    id: string;
    email: string;
    password: string; // demo only
    role: Role;
    memberId?: string;
    name: string;
    createdAt: string;
}

export interface FamilyMember {
    id: string;
    name: string;
    relationship:
        | 'spouse'
        | 'father'
        | 'mother'
        | 'child'
        | 'brother'
        | 'sister';
}

export interface NextOfKin {
    name: string;
    relationship: string;
    contactNumber: string;
}

export interface Member {
    id: string;
    userId: string;
    fullName: string;
    email: string;
    phone: string;
    country: string;
    state: string;
    city: string;
    membershipNumber: number | null;
    membershipStatus?: MembershipStatus;
    eligibilityStatus?: EligibilityStatus;
    status: DisplayMembershipStatus;
    joiningFeeStatus?: JoiningFeeStatus | null;
    nextOfKin: NextOfKin;
    family: FamilyMember[];
    joiningFeeId: string;
    probationStartDate: string | null;
    probationEndDate: string | null;
    appliedAt: string;
    approvedAt: string | null;
    historicalContributionCents?: number | null;
    removedAt: string | null;
    removalReason: string | null;
    reapplicationEligibleAt: string | null;
    rejectedAt: string | null;
    rejectionReason: string | null;
    adminNotes: string;
    photoUrl?: string;
}

export interface JoiningFee {
    id: string;
    memberId: string;
    amount: number;
    status: JoiningFeeStatus;
    paymentReference: string | null;
    submittedAt: string | null;
    verifiedAt: string | null;
    verifiedBy: string | null;
    rejectionReason: string | null;
    receiptId: string | null;
}

export interface Campaign {
    id: string;
    title: string;
    claimId: string | null;
    deceasedName: string;
    deceasedPhotoUrl?: string;
    publicDescription: string;
    adminNotes: string;
    announcementDate: string;
    deadline: string;
    requiredAmount: number;
    expectedContributors: number;
    status: CampaignStatus;
    visibility: 'public' | 'members_only';
    relatedAnnouncementId: string | null;
    createdAt: string;
}

export interface Contribution {
    id: string;
    campaignId: string;
    memberId: string;
    requiredAmount: number;
    status: ContributionStatus;
    paymentReference: string | null;
    submittedAt: string | null;
    verifiedAt: string | null;
    verifiedBy: string | null;
    rejectionReason: string | null;
    receiptId: string | null;
}

export interface Receipt {
    id: string;
    receiptNumber: string;
    memberId: string;
    type: 'joining_fee' | 'campaign_contribution';
    referenceId: string;
    campaignId?: string;
    amount: number;
    paymentMethod: 'Zelle';
    paymentReference: string;
    paymentDate: string;
    verificationDate: string;
    verifiedBy: string;
    createdAt: string;
}

export interface Claim {
    id: string;
    claimReference: string;
    memberId: string;
    /** Server-backed claims only. */
    memberName?: string;
    membershipNumber?: number | null;
    /** Admin review context (server-backed claims only). */
    familyRecordMatch?: boolean;
    familyChanges?: FamilyChange[];
    memberEligible?: boolean;
    nextOfKinMatch?: boolean;
    deceasedName: string;
    relationship: Relationship;
    dateOfDeath: string;
    description: string;
    nextOfKinName: string;
    nextOfKinContact: string;
    supportingDocuments: {
        id?: string;
        name: string;
        type: string;
        documentType?: string;
        documentTypeLabel?: string;
        source?: string;
        sourceLabel?: string;
        claimEventId?: string | null;
        size?: number;
        uploadedAt: string;
    }[];
    /** Grouped evidence: original submission + each information-reply round. */
    evidenceBatches?: {
        key: string;
        label: string;
        note: string | null;
        submittedAt: string | null;
        documents: {
            id?: string;
            name: string;
            type: string;
            documentType?: string;
            documentTypeLabel?: string;
            source?: string;
            sourceLabel?: string;
            claimEventId?: string | null;
            size?: number;
            uploadedAt: string;
        }[];
    }[];
    status: ClaimStatus;
    adminNotes: string;
    submittedAt: string;
    relatedCampaignId: string | null;
    timeline: {
        id?: string;
        date: string;
        event: string;
        actor: string;
        note?: string | null;
    }[];
}

export interface FundDistribution {
    id: string;
    campaignId: string;
    recipientName: string;
    recipientRelationship: string;
    totalExpected: number;
    totalCollected: number;
    verifiedContributions: number;
    administrativeFee: number;
    distributionAmount: number;
    distributedAmount: number;
    remainingBalance: number;
    distributionDate: string | null;
    paymentReference: string | null;
    adminNotes: string;
    status: DistributionStatus;
}

export interface Announcement {
    id: string;
    title: string;
    deceasedName: string;
    deceasedPhotoUrl?: string;
    dateOfDeath: string | null;
    description: string;
    relatedCampaignId: string | null;
    publicationDate: string;
    status: AnnouncementStatus;
}

export interface PublicTestimonial {
    id: string;
    content: string;
    authorName: string;
    publishedAt: string | null;
}

export interface Testimonial {
    id: string;
    memberId: string;
    authorName: string;
    content: string;
    submittedAt: string;
    status: TestimonialStatus;
    adminNotes: string;
}

export interface Notification {
    id: string;
    userId: string;
    type:
        | 'application_submitted'
        | 'application_approved'
        | 'application_rejected'
        | 'membership_number_assigned'
        | 'joining_fee_verification'
        | 'probation_progress'
        | 'eligibility_achieved'
        | 'new_campaign'
        | 'deadline_approaching'
        | 'overdue_contribution'
        | 'payment_verification'
        | 'payment_rejection'
        | 'new_announcement'
        | 'claim_status_update'
        | 'membership_status_change';
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
    link?: string;
}

export interface ContactMessage {
    id: string;
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    submittedAt: string;
    read: boolean;
    adminReply: string | null;
}

/** Server-side pagination metadata sent with paginated Inertia lists. */
export interface PageMeta {
    currentPage: number;
    lastPage: number;
    total: number;
    perPage: number;
}

export interface AdminActivity {
    id: string;
    adminId: string;
    adminName: string;
    action: string;
    target: string;
    timestamp: string;
}

export interface EmailLog {
    id: string;
    to: string;
    recipientName: string;
    subject: string;
    body: string;
    template: string;
    sentAt: string;
    status: 'simulated_sent';
}

export interface WebsiteContent {
    homeHeroHeadline: string;
    homeHeroSubtext: string;
    aboutText: string;
    missionText: string;
    visionText: string;
    membershipOverview: string;
}

export interface Settings {
    organizationName: string;
    officialEmail: string;
    contactNumbers: string[];
    timezone: string;
    currency: string;
    dateFormat: string;
    joiningFee: number;
    probationPeriodDays: number;
    reapplicationWaitingPeriodDays: number;
    campaignDeadlineDays: number;
    administrativeFeePerContribution: number;
    zelleRecipientName: string;
    zelleEmail: string;
    joiningFeeTiming: 'before_approval' | 'after_approval' | 'configurable';
    probationStartEvent:
        | 'approval_date'
        | 'joining_fee_verification'
        | 'configurable';
    existingMemberJoiningFeeExempt: boolean;
    existingMemberProbationExempt: boolean;
    lateContributionHandling: 'flag_only' | 'allow_with_note' | 'configurable';
    feeSettlement: 'deducted_from_funds' | 'paid_separately' | 'configurable';
}

export interface AppData {
    users: User[];
    members: Member[];
    joiningFees: JoiningFee[];
    campaigns: Campaign[];
    contributions: Contribution[];
    receipts: Receipt[];
    claims: Claim[];
    distributions: FundDistribution[];
    announcements: Announcement[];
    testimonials: Testimonial[];
    notifications: Notification[];
    contactMessages: ContactMessage[];
    adminActivities: AdminActivity[];
    emailLogs: EmailLog[];
    websiteContent: WebsiteContent;
    settings: Settings;
    mockToday: string;
}

export interface PublishedAnnouncement {
    id: string;
    title: string;
    deceasedName: string;
    dateOfDeath: string | null;
    description: string;
    photoUrl: string | null;
    publishedAt: string | null;
    campaign?: { id: string; title: string } | null;
}

export interface AdminAnnouncement extends PublishedAnnouncement {
    status: AnnouncementStatus;
    campaignId: string | null;
}

export interface AdminContactMessage {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    subject: string;
    message: string;
    status: 'unread' | 'read' | 'replied';
    submittedAt: string | null;
    reply: string | null;
    repliedAt: string | null;
    repliedBy?: string | null;
}

export interface TeamSectionOption {
    value: string;
    label: string;
}

/** A team member as the admin form edits it. */
export interface AdminTeamMember {
    id: number;
    section: string;
    sectionLabel: string;
    slug: string;
    name: string;
    role: string;
    headline: string;
    bio: string;
    quote: string;
    focusAreas: string;
    photoUrl: string | null;
    sortOrder: number;
    isPublished: boolean;
    initials: string;
}

/** A team member as the public website shows them. */
export interface TeamMemberCard {
    slug: string;
    name: string;
    initials: string;
    role: string | null;
    headline: string | null;
    bio: string[];
    quote: string | null;
    focusAreas: string[];
    photoUrl: string | null;
    hasProfile: boolean;
}

/** A FAQ as the public website shows it. */
export interface PublicFaq {
    id: number;
    category: string;
    question: string;
    answer: string;
}

/** A FAQ as the admin pages edit it. */
export interface AdminFaq extends PublicFaq {
    sortOrder: number;
    isPublished: boolean;
}
