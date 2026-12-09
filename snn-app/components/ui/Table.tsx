import React from "react";
import { cn } from "@/lib/utils";

interface TableProps {
  headers: React.ReactNode[];
  children: React.ReactNode;
  className?: string;
}

export function Table({ headers, children, className }: TableProps) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-sage/70", className)}>
      <table className="w-full text-sm">
        <thead className="bg-sage/50 text-brand">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="text-left font-semibold px-4 py-3 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-sage/70 bg-white">{children}</tbody>
      </table>
    </div>
  );
}

export function TableRow({ children }: { children: React.ReactNode }) {
  return <tr className="hover:bg-ivory/50 transition-colors">{children}</tr>;
}

export function TableCell({ className, children, colSpan }: { className?: string; children: React.ReactNode; colSpan?: number }) {
  return <td colSpan={colSpan} className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}
