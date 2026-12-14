import { Progress as ShadcnProgress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const bars: Record<string, string> = {
    brand: '[&>div]:bg-primary',
    gold: '[&>div]:bg-gold',
    success: '[&>div]:bg-success dark:[&>div]:bg-(--tone-success)',
    warning: '[&>div]:bg-warning dark:[&>div]:bg-(--tone-warning)',
    error: '[&>div]:bg-error dark:[&>div]:bg-(--tone-error)',
};

export function Progress({
    value,
    max = 100,
    className,
    showLabel = false,
    variant = 'brand',
}: {
    value: number;
    max?: number;
    className?: string;
    showLabel?: boolean;
    variant?: 'brand' | 'gold' | 'success' | 'warning' | 'error';
}) {
    const pct = Math.min(100, Math.round((value / max) * 100));

    return (
        <div className={cn('w-full', className)}>
            <ShadcnProgress
                value={pct}
                className={cn('h-2 bg-sage', bars[variant])}
            />
            {showLabel && (
                <p className="mt-1 text-right text-xs text-ink/60">{pct}%</p>
            )}
        </div>
    );
}
