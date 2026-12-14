"use client";

import { AlertTriangle, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { CartIssue } from "@/types";

type CartIssuesProps = {
  issues: CartIssue[];
  compact?: boolean;
  className?: string;
};

export function CartIssues({ issues, compact, className }: CartIssuesProps) {
  const { removeItem } = useStore();

  if (issues.length === 0) return null;

  return (
    <section
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-2xl border border-butter-deep/30 bg-butter/35 p-3.5",
        className,
      )}
    >
      <h2 className="flex items-center gap-2 text-xs font-semibold text-plum">
        <AlertTriangle className="size-4 shrink-0 text-plum/70" aria-hidden="true" />
        تنبيهات السلة
      </h2>

      <ul className="mt-2.5 space-y-2">
        {issues.map((issue) => (
          <li
            key={`${issue.key}:${issue.code}`}
            className="flex items-start justify-between gap-2 rounded-xl bg-white/55 px-3 py-2"
          >
            <div className="min-w-0">
              <p
                className={cn(
                  "text-[0.72rem] leading-relaxed text-plum",
                  compact && "text-[0.68rem]",
                )}
              >
                {issue.message}
              </p>
              {issue.productName ? (
                <p className="mt-0.5 truncate text-[0.62rem] text-muted">
                  {issue.productName}
                </p>
              ) : null}
            </div>

            {issue.code !== "quantity_adjusted" ? (
              <button
                type="button"
                onClick={() => removeItem(issue.productId, issue.variantId)}
                aria-label={`حذف ${issue.productName ?? "السطر ده"} من السلة`}
                className="grid size-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-pink/60 hover:text-plum"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
