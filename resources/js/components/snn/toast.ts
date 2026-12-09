import { toast as sonner } from 'sonner';

interface ToastInput {
    type?: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message?: string;
}

const api = {
    toast: ({ type = 'info', title, message }: ToastInput) =>
        sonner[type](title, { description: message }),
    success: (title: string, message?: string) =>
        sonner.success(title, { description: message }),
    error: (title: string, message?: string) =>
        sonner.error(title, { description: message }),
    info: (title: string, message?: string) =>
        sonner.info(title, { description: message }),
    warning: (title: string, message?: string) =>
        sonner.warning(title, { description: message }),
};

/** Prototype-compatible toast hook backed by sonner. */
export function useToast() {
    return api;
}
