"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  MessageSquareText,
  Settings,
  Store,
  Users,
} from "lucide-react";
import {
  HOST_PREFERENCES_EVENT,
  readHostPreferences,
} from "@/lib/host-preferences";
import { cn } from "@/lib/utils";

const NAV = [
  {
    href: "/dashboard",
    label: "Events",
    icon: CalendarDays,
    match: (p: string) => p === "/dashboard" || p.startsWith("/events"),
  },
  {
    href: "/vendors",
    label: "Vendors",
    icon: Store,
    match: (p: string) => p.startsWith("/vendors"),
  },
  {
    href: "/assistant",
    label: "Assistant",
    icon: MessageSquareText,
    match: (p: string) => p.startsWith("/assistant"),
  },
  {
    href: "/people",
    label: "People",
    icon: Users,
    match: (p: string) => p.startsWith("/people"),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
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
        "relative flex w-full flex-col border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-xl lg:min-h-screen lg:border-b-0 lg:border-r",
        compact ? "lg:w-52" : "lg:w-64",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top_left,var(--hero-glow),transparent_70%)]"
      />
      <div
        className={cn(
          "relative flex h-16 items-center gap-2.5",
          compact ? "px-4" : "px-5",
        )}
      >
        <span
          aria-hidden
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-foreground)] shadow-[var(--shadow-sm)]"
        >
          G
        </span>
        <Link
          href="/dashboard"
          className="font-[family-name:var(--font-display)] text-lg tracking-tight text-[var(--foreground)]"
        >
          GatherCount
        </Link>
      </div>
      <nav
        className={cn(
          "relative flex gap-1 overflow-x-auto pb-3 lg:flex-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-6",
          compact ? "px-2 lg:px-2" : "px-3 lg:px-3",
        )}
      >
        {NAV.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              className={cn(
                "gc-nav-link inline-flex items-center gap-2.5 whitespace-nowrap text-sm",
                compact ? "px-2.5 py-2" : "px-3 py-2.5",
                active && "gc-nav-link-active",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-[var(--accent-hover)]" : "opacity-70",
                )}
                aria-hidden
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
