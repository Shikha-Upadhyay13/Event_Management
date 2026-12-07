"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  HOST_PREFERENCES_EVENT,
  readHostPreferences,
} from "@/lib/host-preferences";
import { cn } from "@/lib/utils";

const NAV = [
  {
    href: "/dashboard",
    label: "Events",
    match: (p: string) => p === "/dashboard" || p.startsWith("/events"),
  },
  {
    href: "/vendors",
    label: "Vendors",
    match: (p: string) => p.startsWith("/vendors"),
  },
  {
    href: "/assistant",
    label: "Assistant",
    match: (p: string) => p.startsWith("/assistant"),
  },
  {
    href: "/people",
    label: "People",
    match: (p: string) => p.startsWith("/people"),
  },
  {
    href: "/settings",
    label: "Settings",
    match: (p: string) => p.startsWith("/settings"),
  },
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const sync = () => setCompact(readHostPreferences().compactSidebar);
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(HOST_PREFERENCES_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(HOST_PREFERENCES_EVENT, sync);
    };
  }, []);

  return (
    <aside
      className={cn(
        "flex w-full flex-col border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur lg:border-b-0 lg:border-r",
        compact ? "lg:w-48" : "lg:w-60",
      )}
    >
      <div className={cn("flex h-16 items-center", compact ? "px-4" : "px-5")}>
        <Link
          href="/dashboard"
          className="font-[family-name:var(--font-display)] text-lg tracking-tight text-[var(--foreground)]"
        >
          GatherCount
        </Link>
      </div>
      <nav
        className={cn(
          "flex gap-1 overflow-x-auto pb-3 lg:flex-col lg:overflow-visible lg:pb-6",
          compact ? "px-2 lg:px-2" : "px-3 lg:px-3",
        )}
      >
        {NAV.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              className={cn(
                "gc-nav-link whitespace-nowrap text-sm",
                compact ? "px-2.5 py-2" : "px-3 py-2.5",
                active && "gc-nav-link-active",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
