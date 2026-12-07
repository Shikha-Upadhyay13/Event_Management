"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

  return (
    <aside className="flex w-full flex-col border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur lg:w-60 lg:border-b-0 lg:border-r">
      <div className="flex h-16 items-center px-5">
        <Link
          href="/dashboard"
          className="font-[family-name:var(--font-display)] text-lg tracking-tight text-[var(--foreground)]"
        >
          GatherCount
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-6">
        {NAV.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              className={cn(
                "gc-nav-link whitespace-nowrap px-3 py-2.5 text-sm",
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
