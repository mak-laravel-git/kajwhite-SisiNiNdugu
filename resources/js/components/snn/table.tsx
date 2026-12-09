import type { ReactNode } from 'react';
import {
    Table as ShadcnTable,
    TableBody,
    TableCell as ShadcnTableCell,
    TableHead,
    TableHeader,
    TableRow as ShadcnTableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export function Table({
    headers,
    children,
    className,
}: {
    headers: ReactNode[];
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'overflow-x-auto rounded-lg border border-sage/70 bg-white',
                className,
            )}
        >
            <ShadcnTable>
                <TableHeader className="bg-sage/50">
                    <ShadcnTableRow className="hover:bg-transparent">
                        {headers.map((h, i) => (
                            <TableHead
                                key={i}
                                className="h-auto px-4 py-3 text-left font-semibold whitespace-nowrap text-brand"
                            >
                                {h}
                            </TableHead>
                        ))}
                    </ShadcnTableRow>
                </TableHeader>
                <TableBody>{children}</TableBody>
            </ShadcnTable>
        </div>
    );
}

export function TableRow({ children }: { children: ReactNode }) {
    return (
        <ShadcnTableRow className="border-sage/70 hover:bg-ivory/50">
            {children}
        </ShadcnTableRow>
    );
}

export function TableCell({
    className,
    children,
    colSpan,
}: {
    className?: string;
    children: ReactNode;
    colSpan?: number;
}) {
    return (
        <ShadcnTableCell
            colSpan={colSpan}
            className={cn(
                'px-4 py-3 align-middle whitespace-normal',
                className,
            )}
        >
            {children}
        </ShadcnTableCell>
    );
}
