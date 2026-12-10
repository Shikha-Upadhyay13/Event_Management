"use client";

import { useState, useTransition } from "react";
import {
  buildReadinessSummaryText,
  type DayOfReadiness,
  type ReadinessTab,
} from "@/lib/day-of-readiness";
import { waMeLink } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/utils";

export function DayOfReadinessCard({
  eventTitle,
  readiness,
  onOpenTab,
  compact = false,
}: {
  eventTitle: string;
  readiness: DayOfReadiness;
  onOpenTab: (tab: ReadinessTab) => void;
  compact?: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

  const summary = buildReadinessSummaryText({ eventTitle, readiness });
  const openItems = readiness.items.filter((item) => item.status !== "ok");

  function copySummary() {
    setMessage(null);
    startTransition(async () => {
      try {
        await navigator.clipboard.writeText(summary);
        setTone("success");
        setMessage("Readiness summary copied");
      } catch {
        setTone("error");
        setMessage("Could not copy. Try again.");
      }
    });
  }

  function shareWhatsApp() {
    setMessage(null);
    startTransition(() => {
      window.open(waMeLink(summary), "_blank", "noopener,noreferrer");
      setTone("success");
      setMessage("Opened WhatsApp · readiness");
    });
  }

  return (
    <section className="gc-panel space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Day-of readiness
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {readiness.readyCount}/{readiness.totalCount} ready ·{" "}
            {readiness.scorePercent}%
            {openItems.length === 0
              ? " — looking solid for run day."
              : " — close the gaps below before the first segment."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={copySummary}
          >
            Copy checklist
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={shareWhatsApp}
          >
            Share on WhatsApp
          </Button>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all"
          style={{ width: `${readiness.scorePercent}%` }}
        />
      </div>

      <FormMessage message={message} tone={tone} />

      <ul className={cn("space-y-2", compact && "space-y-1.5")}>
        {(compact ? openItems.slice(0, 4) : readiness.items).map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpenTab(item.tab)}
              className="flex w-full items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-left transition-colors hover:border-[var(--accent-soft-border)] hover:bg-[var(--surface-muted)]"
            >
              <span
                className={cn(
                  "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                  item.status === "ok" &&
                    "bg-[var(--accent-soft)] text-[var(--accent-hover)]",
                  item.status === "warn" &&
                    "bg-[var(--surface-muted)] text-[var(--foreground)]",
                  item.status === "todo" &&
                    "border border-[var(--border)] text-[var(--muted)]",
                )}
                aria-hidden
              >
                {item.status === "ok" ? "✓" : item.status === "warn" ? "!" : "·"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-[var(--foreground)]">
                  {item.label}
                </span>
                <span className="mt-0.5 block text-sm text-[var(--muted)]">
                  {item.detail}
                </span>
              </span>
              <span className="shrink-0 text-xs text-[var(--accent-hover)]">
                Open →
              </span>
            </button>
          </li>
        ))}
      </ul>

      {compact && openItems.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          All readiness checks look good. Share the coordinator brief next.
        </p>
      ) : null}

      {compact && openItems.length > 4 ? (
        <p className="text-xs text-[var(--muted)]">
          +{openItems.length - 4} more open items on Overview.
        </p>
      ) : null}
    </section>
  );
}
