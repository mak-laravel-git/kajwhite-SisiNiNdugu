import { router } from '@inertiajs/react';
import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    useSyncExternalStore,
} from 'react';
import { useStore } from './store';
import type { User } from './types';

type Portal = 'admin' | 'member' | null;

/**
 * `withApp` renders outside the Inertia page context, so the current portal is
 * tracked from the initial page payload and every subsequent navigation.
 */
function readInitialPortal(): Portal {
    if (typeof document === 'undefined') {
        return null;
    }

    const el =
        document.querySelector('script[data-page]') ??
        document.getElementById('app');
    const raw =
        el?.getAttribute('data-page') === 'app'
            ? el.textContent
            : el?.getAttribute('data-page');

    try {
        return (JSON.parse(raw ?? '{}').props?.portal as Portal) ?? null;
    } catch {
        return null;
    }
}

let currentPortal: Portal = readInitialPortal();
const portalListeners = new Set<() => void>();

if (typeof window !== 'undefined') {
    router.on('navigate', (event) => {
        currentPortal = (event.detail.page.props.portal as Portal) ?? null;
        portalListeners.forEach((listener) => listener());
    });
}

function usePortal(): Portal {
    return useSyncExternalStore(
        (listener) => {
            portalListeners.add(listener);

            return () => portalListeners.delete(listener);
        },
        () => currentPortal,
        () => null,
    );
}

const PERSONA_KEY = 'snn_member_persona_v1';

interface AuthContextValue {
    user: User | null;
    /** Member demo personas (fixture data only) */
    personas: User[];
    loginAs: (userId: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Bridges the real Laravel session (Inertia shared `portal`) to the fixture
 * data used by the UI-only dashboards. Admin portal -> first fixture admin,
 * member portal -> the selected fixture member persona.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { data } = useStore();
    const portal = usePortal();
    const [personaId, setPersonaId] = useState<string>(() => {
        if (typeof window === 'undefined') {
            return 'u-member-1';
        }

        return localStorage.getItem(PERSONA_KEY) ?? 'u-member-1';
    });

    const personas = useMemo(
        () => data.users.filter((u) => u.role === 'member'),
        [data.users],
    );

    const user = useMemo<User | null>(() => {
        if (portal === 'admin') {
            return data.users.find((u) => u.role === 'admin') ?? null;
        }

        if (portal === 'member') {
            return (
                data.users.find((u) => u.id === personaId) ??
                personas[0] ??
                null
            );
        }

        return null;
    }, [portal, data.users, personaId, personas]);

    const loginAs = useCallback((userId: string) => {
        setPersonaId(userId);
        localStorage.setItem(PERSONA_KEY, userId);
    }, []);

    const logout = useCallback(() => {
        router.post('/logout');
    }, []);

    return (
        <AuthContext.Provider value={{ user, personas, loginAs, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);

    if (!ctx) {
        throw new Error('useAuth must be used within AuthProvider');
    }

    return ctx;
}
