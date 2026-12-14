import { Lock } from 'lucide-react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';

export interface Rule {
    label: string;
    value: string;
    note?: string;
}

/** Organization rules an admin can read but not change from the panel. */
export function RuleList({ title, rules }: { title: string; rules: Rule[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-gold" />
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <dl className="divide-y divide-sage/70">
                    {rules.map((rule) => (
                        <div
                            key={rule.label}
                            className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[14rem_1fr] sm:gap-4"
                        >
                            <dt className="text-sm text-ink/60">
                                {rule.label}
                            </dt>
                            <dd className="text-sm font-medium text-brand">
                                {rule.value}
                                {rule.note && (
                                    <span className="mt-0.5 block text-xs font-normal text-ink/60">
                                        {rule.note}
                                    </span>
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>
            </CardContent>
        </Card>
    );
}
