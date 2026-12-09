import type { ReactNode } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Button } from './button';

const sizes = {
    sm: 'sm:max-w-md',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-2xl',
    xl: 'sm:max-w-4xl',
};

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    children?: ReactNode;
    size?: keyof typeof sizes;
    footer?: ReactNode;
}

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    size = 'md',
    footer,
}: ModalProps) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent
                className={cn(
                    'max-h-[90vh] gap-4 overflow-y-auto',
                    sizes[size],
                )}
            >
                <DialogHeader>
                    <DialogTitle className="font-heading text-lg font-semibold text-brand">
                        {title ?? 'Dialog'}
                    </DialogTitle>
                    <DialogDescription
                        className={cn('text-ink/70', !description && 'sr-only')}
                    >
                        {description ?? title ?? 'Dialog'}
                    </DialogDescription>
                </DialogHeader>
                <div>{children}</div>
                {footer && (
                    <DialogFooter className="gap-2">{footer}</DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}

export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
}: {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
}) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            size="sm"
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={danger ? 'danger' : 'primary'}
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        />
    );
}
