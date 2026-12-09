"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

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
        <div className="text-sm text-ink/60 py-3">
          Showing {totalItems} of {totalItems}
        </div>
      );
    }
    return null;
  }

  // Show up to 5 page numbers around current
  const pages: (number | "...")[] = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  if (start > 1) pages.push(1);
  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push("...");
  if (end < totalPages) pages.push(totalPages);

  const from = (currentPage - 1) * (pageSize ?? 0) + 1;
  const to = Math.min(currentPage * (pageSize ?? 0), totalItems ?? 0);

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 py-3">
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
          p === "..." ? (
            <span key={`ellipsis-${i}`} className="px-2 text-ink/50">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={cn(
                "h-9 min-w-9 px-3 rounded-md text-sm font-medium transition-colors",
                p === currentPage
                  ? "bg-brand text-white"
                  : "text-brand hover:bg-sage border border-sage/70"
              )}
              aria-current={p === currentPage ? "page" : undefined}
            >
              {p}
            </button>
          )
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
