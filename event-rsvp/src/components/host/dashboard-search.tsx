"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function DashboardSearch({ defaultQuery }: { defaultQuery: string }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultQuery);

  return (
    <form
      className="gc-panel flex flex-wrap items-end gap-3 p-4 sm:p-5"
      action="/dashboard"
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = q.trim();
        router.push(trimmed ? `/dashboard?q=${encodeURIComponent(trimmed)}` : "/dashboard");
      }}
    >
      <div className="min-w-[14rem] flex-1">
        <label htmlFor="q" className="text-sm text-[var(--muted)]">
          Search title, city, or names
        </label>
        <Input
          id="q"
          name="q"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Delhi, Ananya, birthday…"
          className="mt-1.5"
        />
      </div>
      <Button type="submit" variant="secondary">
        Filter
      </Button>
      {q.trim() ? (
        <Button asChild variant="ghost">
          <Link href="/dashboard">Clear</Link>
        </Button>
      ) : null}
    </form>
  );
}
