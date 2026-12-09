import { TrendingDown, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
    label: string;
    value: string | number;
    icon?: LucideIcon;
    delta?: { value: string; positive?: boolean };
    hint?: string;
    className?: string;
    accent?: 'brand' | 'gold' | 'success' | 'warning' | 'error' | 'info';
}

const accents: Record<string, string> = {
    brand: 'bg-brand/10 text-brand',
    gold: 'bg-gold/10 text-gold-dark',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    error: 'bg-error-soft text-error',
    info: 'bg-info-soft text-info',
};

export function StatCard({
    label,
    value,
    icon: Icon,
    delta,
    hint,
    className,
    accent = 'brand',
}: StatCardProps) {
    return (
        <Card
            className={cn(
                'gap-0 rounded-lg border-sage/70 p-5 py-5 shadow-sm',
                className,
            )}
        >
            <div className="flex items-start justify-between">
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink/60">
                        {label}
                    </p>
                    <p className="mt-1.5 font-heading text-2xl font-bold text-brand">
                        {value}
                    </p>
                    {hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
                    {delta && (
                        <div className="mt-2 flex items-center gap-1 text-xs">
                            {delta.positive ? (
                                <TrendingUp className="h-3.5 w-3.5 text-success" />
                            ) : (
                                <TrendingDown className="h-3.5 w-3.5 text-error" />
                            )}
                            <span
                                className={
                                    delta.positive
                                        ? 'text-success'
                                        : 'text-error'
                                }
                            >
                                {delta.value}
                            </span>
                        </div>
                    )}
                </div>
                {Icon && (
                    <div
                        className={cn(
                            'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg',
                            accents[accent],
                        )}
                    >
                        <Icon className="h-5 w-5" />
                    </div>
                )}
            </div>
        </Card>
    );
}
