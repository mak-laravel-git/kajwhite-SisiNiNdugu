import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: {
    icon?: ReactNode;
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <Empty className={cn('py-12', className)}>
            <EmptyHeader>
                <EmptyMedia
                    variant="icon"
                    className="size-12 rounded-full bg-sage text-brand/60"
                >
                    {icon ?? <Inbox className="h-6 w-6" />}
                </EmptyMedia>
                <EmptyTitle className="font-heading text-base font-semibold text-brand">
                    {title}
                </EmptyTitle>
                {description && (
                    <EmptyDescription className="text-ink/60">
                        {description}
                    </EmptyDescription>
                )}
            </EmptyHeader>
            {action && <EmptyContent>{action}</EmptyContent>}
        </Empty>
    );
}
