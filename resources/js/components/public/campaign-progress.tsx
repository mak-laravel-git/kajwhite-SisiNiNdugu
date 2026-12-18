import { Progress } from '@/components/snn/progress';
import { formatCurrency } from '@/lib/utils';

export function CampaignProgress({
    goalCents,
    collectedCents,
    percent,
}: {
    goalCents: number | null;
    collectedCents: number;
    percent: number;
}) {
    if (goalCents === null || goalCents <= 0) {
        return null;
    }

    return (
        <div className="space-y-2">
            <div className="flex items-end justify-between gap-3 text-sm">
                <div>
                    <p className="text-xs text-ink/60">Collected</p>
                    <p className="font-semibold text-brand">
                        {formatCurrency(collectedCents / 100)}
                    </p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-ink/60">Target</p>
                    <p className="font-semibold text-ink">
                        {formatCurrency(goalCents / 100)}
                    </p>
                </div>
            </div>
            <Progress value={percent} variant="success" />
            <p className="text-xs font-medium text-ink/70">
                {percent}% collected
            </p>
        </div>
    );
}
