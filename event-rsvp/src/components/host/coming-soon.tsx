import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ComingSoon({
  title,
  description,
  phase,
}: {
  title: string;
  description: string;
  phase: string;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
      <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent)]">
        {phase}
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl">
        {title}
      </h1>
      <p className="mt-3 text-[var(--muted)]">{description}</p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Back to events</Link>
      </Button>
    </div>
  );
}
