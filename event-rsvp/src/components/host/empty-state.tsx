import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="gc-empty relative overflow-hidden px-6 py-12 text-center sm:px-10">
      <div
        aria-hidden
        className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-hover)] shadow-[var(--shadow-sm)]"
      >
        <span className="font-[family-name:var(--font-display)] text-lg">·</span>
      </div>
      <p className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--foreground)]">
        {title}
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
        {description}
      </p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
