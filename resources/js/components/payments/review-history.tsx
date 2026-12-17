import { formatDate } from '@/lib/utils';

export type Review = {
    action: 'verified' | 'rejected';
    role: 'admin' | 'family';
    name: string;
    at: string | null;
    reason: string | null;
};

/** Who verified or rejected a payment, oldest first. */
export function ReviewHistory({ reviews }: { reviews: Review[] }) {
    if (reviews.length === 0) {
        return null;
    }

    return (
        <div className="space-y-2 border-t border-sage/70 pt-3">
            <p className="text-xs text-ink/50">Review history</p>
            <ul className="space-y-1">
                {reviews.map((review, index) => (
                    <li key={index}>
                        <span className="font-medium">
                            {review.action === 'verified'
                                ? 'Verified'
                                : 'Rejected'}{' '}
                            by {review.name}
                        </span>{' '}
                        <span className="rounded-full bg-sage/50 px-2 py-0.5 text-sm">
                            {review.role === 'family' ? 'Family' : 'Admin'}
                        </span>{' '}
                        <span className="text-ink/60">
                            {formatDate(review.at)}
                        </span>
                        {review.reason && (
                            <p className="text-destructive">{review.reason}</p>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
