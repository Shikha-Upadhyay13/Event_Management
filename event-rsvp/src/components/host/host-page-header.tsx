import type { ReactNode } from "react";

export function HostPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[calc(var(--radius)+0.35rem)] border border-[var(--border)]/80 bg-[var(--surface)]/85 p-6 shadow-[var(--shadow-sm)] sm:p-7">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-[var(--hero-glow)] blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 left-6 h-36 w-36 rounded-full bg-[var(--warm-glow)] blur-2xl"
      />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          {eyebrow ? (
            <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-hover)] uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl tracking-tight sm:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 text-[var(--muted)]">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}
