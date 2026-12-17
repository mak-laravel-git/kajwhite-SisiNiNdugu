import type { Auth } from '@/types/auth';
import type { Organization } from '@/types/organization';

declare module 'react' {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            organization?: Organization;
            auth: Auth;
            sidebarOpen: boolean;
            portal?: 'admin' | 'member' | null;
            membershipStatus?: string | null;
            eligibilityStatus?: string | null;
            isApprovedMember?: boolean;
            canEditMembershipInfo?: boolean;
            hasPendingChangeRequest?: boolean;
            snnPolicy: {
                probationDays: number;
                reapplicationWaitDays: number;
                campaignDeadlineDays: number;
                annualFee: number;
            };
            [key: string]: unknown;
        };
    }
}
