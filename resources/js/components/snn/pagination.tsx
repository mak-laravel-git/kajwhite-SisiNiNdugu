import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    totalItems?: number;
    pageSize?: number;
}

export function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    totalItems,
    pageSize,
}: PaginationProps) {
    if (totalPages <= 1) {
        if (totalItems !== undefined && pageSize !== undefined) {
            return (
                <div className="py-3 text-sm text-ink/60">
                    Showing {totalItems} of {totalItems}
                </div>
            );
        }

        return null;
    }

    const pages: (number | '...')[] = [];
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);

    if (start > 1) {
        pages.push(1);
    }

    if (start > 2) {
        pages.push('...');
    }

    for (let i = start; i <= end; i++) {
        pages.push(i);
    }

    if (end < totalPages - 1) {
        pages.push('...');
    }

    if (end < totalPages) {
        pages.push(totalPages);
    }

    const from = (currentPage - 1) * (pageSize ?? 0) + 1;
    const to = Math.min(currentPage * (pageSize ?? 0), totalItems ?? 0);

    return (
        <div className="flex flex-col items-start justify-between gap-3 py-3 sm:flex-row sm:items-center">
            {totalItems !== undefined && pageSize !== undefined && (
                <p className="text-sm text-ink/60">
                    Showing {from}–{to} of {totalItems}
                </p>
            )}
            <div className="flex items-center gap-1">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                {pages.map((p, i) =>
                    p === '...' ? (
                        <span key={`e-${i}`} className="px-2 text-ink/50">
                            …
                        </span>
                    ) : (
                        <Button
                            key={p}
                            size="sm"
                            variant={p === currentPage ? 'primary' : 'outline'}
                            className={cn(
                                'min-w-9 px-3',
                                p !== currentPage && 'border-sage/70',
                            )}
                            onClick={() => onPageChange(p)}
                            aria-current={
                                p === currentPage ? 'page' : undefined
                            }
                        >
                            {p}
                        </Button>
                    ),
                )}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                >
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
