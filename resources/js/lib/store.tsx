import React, {
    createContext,
    useContext,
    useEffect,
    useReducer,
    useRef,
    useCallback,
} from 'react';
import { INITIAL_DATA } from './mockData';
import type {
    AppData,
    Member,
    User,
    Notification,
    Receipt,
    Contribution,
    Campaign,
    Claim,
    FundDistribution,
    Announcement,
    Testimonial,
    JoiningFee,
    AdminActivity,
    EmailLog,
    ContactMessage,
    Settings,
    WebsiteContent,
} from './types';

const STORAGE_KEY = 'snn_app_data_v1';

// ---------- Actions ----------
type Action =
    | { type: 'RESET' }
    | { type: 'HYDRATE'; payload: AppData }
    | { type: 'ADD_MEMBER'; member: Member; user: User }
    | { type: 'UPDATE_MEMBER'; member: Member }
    | { type: 'ADD_NOTIFICATION'; notification: Notification }
    | { type: 'MARK_NOTIFICATION_READ'; id: string }
    | { type: 'MARK_ALL_NOTIFICATIONS_READ'; userId: string }
    | { type: 'ADD_RECEIPT'; receipt: Receipt }
    | { type: 'UPDATE_CONTRIBUTION'; contribution: Contribution }
    | { type: 'UPDATE_JOINING_FEE'; joiningFee: JoiningFee }
    | { type: 'ADD_CAMPAIGN'; campaign: Campaign }
    | { type: 'UPDATE_CAMPAIGN'; campaign: Campaign }
    | { type: 'ADD_CLAIM'; claim: Claim }
    | { type: 'UPDATE_CLAIM'; claim: Claim }
    | { type: 'ADD_DISTRIBUTION'; distribution: FundDistribution }
    | { type: 'UPDATE_DISTRIBUTION'; distribution: FundDistribution }
    | { type: 'ADD_ANNOUNCEMENT'; announcement: Announcement }
    | { type: 'UPDATE_ANNOUNCEMENT'; announcement: Announcement }
    | { type: 'ADD_TESTIMONIAL'; testimonial: Testimonial }
    | { type: 'UPDATE_TESTIMONIAL'; testimonial: Testimonial }
    | { type: 'ADD_CONTACT_MESSAGE'; message: ContactMessage }
    | { type: 'UPDATE_CONTACT_MESSAGE'; message: ContactMessage }
    | { type: 'ADD_ADMIN_ACTIVITY'; activity: AdminActivity }
    | { type: 'ADD_EMAIL_LOG'; log: EmailLog }
    | { type: 'UPDATE_SETTINGS'; settings: Settings }
    | { type: 'UPDATE_WEBSITE_CONTENT'; content: WebsiteContent };

function reducer(state: AppData, action: Action): AppData {
    switch (action.type) {
        case 'RESET':
            return JSON.parse(JSON.stringify(INITIAL_DATA));
        case 'HYDRATE':
            return action.payload;
        case 'ADD_MEMBER':
            return {
                ...state,
                members: [...state.members, action.member],
                users: [...state.users, action.user],
            };
        case 'UPDATE_MEMBER':
            return {
                ...state,
                members: state.members.map((m) =>
                    m.id === action.member.id ? action.member : m,
                ),
            };
        case 'ADD_NOTIFICATION':
            return {
                ...state,
                notifications: [...state.notifications, action.notification],
            };
        case 'MARK_NOTIFICATION_READ':
            return {
                ...state,
                notifications: state.notifications.map((n) =>
                    n.id === action.id ? { ...n, read: true } : n,
                ),
            };
        case 'MARK_ALL_NOTIFICATIONS_READ':
            return {
                ...state,
                notifications: state.notifications.map((n) =>
                    n.userId === action.userId ? { ...n, read: true } : n,
                ),
            };
        case 'ADD_RECEIPT':
            return { ...state, receipts: [...state.receipts, action.receipt] };
        case 'UPDATE_CONTRIBUTION':
            return {
                ...state,
                contributions: state.contributions.map((c) =>
                    c.id === action.contribution.id ? action.contribution : c,
                ),
            };
        case 'UPDATE_JOINING_FEE':
            return {
                ...state,
                joiningFees: state.joiningFees.map((j) =>
                    j.id === action.joiningFee.id ? action.joiningFee : j,
                ),
            };
        case 'ADD_CAMPAIGN':
            return {
                ...state,
                campaigns: [...state.campaigns, action.campaign],
            };
        case 'UPDATE_CAMPAIGN':
            return {
                ...state,
                campaigns: state.campaigns.map((c) =>
                    c.id === action.campaign.id ? action.campaign : c,
                ),
            };
        case 'ADD_CLAIM':
            return { ...state, claims: [...state.claims, action.claim] };
        case 'UPDATE_CLAIM':
            return {
                ...state,
                claims: state.claims.map((c) =>
                    c.id === action.claim.id ? action.claim : c,
                ),
            };
        case 'ADD_DISTRIBUTION':
            return {
                ...state,
                distributions: [...state.distributions, action.distribution],
            };
        case 'UPDATE_DISTRIBUTION':
            return {
                ...state,
                distributions: state.distributions.map((d) =>
                    d.id === action.distribution.id ? action.distribution : d,
                ),
            };
        case 'ADD_ANNOUNCEMENT':
            return {
                ...state,
                announcements: [...state.announcements, action.announcement],
            };
        case 'UPDATE_ANNOUNCEMENT':
            return {
                ...state,
                announcements: state.announcements.map((a) =>
                    a.id === action.announcement.id ? action.announcement : a,
                ),
            };
        case 'ADD_TESTIMONIAL':
            return {
                ...state,
                testimonials: [...state.testimonials, action.testimonial],
            };
        case 'UPDATE_TESTIMONIAL':
            return {
                ...state,
                testimonials: state.testimonials.map((t) =>
                    t.id === action.testimonial.id ? action.testimonial : t,
                ),
            };
        case 'ADD_CONTACT_MESSAGE':
            return {
                ...state,
                contactMessages: [...state.contactMessages, action.message],
            };
        case 'UPDATE_CONTACT_MESSAGE':
            return {
                ...state,
                contactMessages: state.contactMessages.map((m) =>
                    m.id === action.message.id ? action.message : m,
                ),
            };
        case 'ADD_ADMIN_ACTIVITY':
            return {
                ...state,
                adminActivities: [
                    action.activity,
                    ...state.adminActivities,
                ].slice(0, 200),
            };
        case 'ADD_EMAIL_LOG':
            return {
                ...state,
                emailLogs: [action.log, ...state.emailLogs].slice(0, 200),
            };
        case 'UPDATE_SETTINGS':
            return { ...state, settings: action.settings };
        case 'UPDATE_WEBSITE_CONTENT':
            return { ...state, websiteContent: action.content };
        default:
            return state;
    }
}

// ---------- Context ----------
interface StoreContextValue {
    data: AppData;
    dispatch: React.Dispatch<Action>;
    resetData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [data, dispatch] = useReducer(reducer, INITIAL_DATA);
    const hydratedRef = useRef(false);

    // Hydrate from localStorage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);

            if (stored) {
                const parsed = JSON.parse(stored);
                dispatch({ type: 'HYDRATE', payload: parsed });
            }
        } catch {
            console.warn('Failed to hydrate SNN data, using defaults');
        }

        hydratedRef.current = true;
    }, []);

    // Persist on every change
    useEffect(() => {
        if (!hydratedRef.current) {
            return;
        }

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {
            console.warn('Failed to persist SNN data');
        }
    }, [data]);

    const resetData = useCallback(() => {
        dispatch({ type: 'RESET' });
    }, []);

    return (
        <StoreContext.Provider value={{ data, dispatch, resetData }}>
            {children}
        </StoreContext.Provider>
    );
}

export function useStore() {
    const ctx = useContext(StoreContext);

    if (!ctx) {
        throw new Error('useStore must be used within StoreProvider');
    }

    return ctx;
}

// ---------- Helper hooks ----------
export function useMembers() {
    const { data } = useStore();

    return data.members;
}

export function useUserById(id?: string) {
    const { data } = useStore();

    return id ? data.users.find((u) => u.id === id) : undefined;
}

export function useMemberById(id?: string) {
    const { data } = useStore();

    return id ? data.members.find((m) => m.id === id) : undefined;
}

export function useMemberByEmail(email: string) {
    const { data } = useStore();
    const user = data.users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase(),
    );

    return user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : undefined;
}

// Utility to generate next sequential membership number
export function getNextMembershipNumber(data: AppData): number {
    const numbers = data.members
        .map((m) => m.membershipNumber)
        .filter((n): n is number => n !== null);

    return numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
}
