"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/#journey", label: "Journey" },
  { href: "/#platform", label: "Platform" },
  { href: "/#events", label: "Events" },
  { href: "/#pricing", label: "Pricing" },
] as const;

export function PublicShell({
  children,
  signedIn,
}: {
  children: React.ReactNode;
  signedIn: boolean;
}) {
  const pathname = usePathname();
  const hideNav = pathname.startsWith("/login");

  if (hideNav) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/80 bg-[var(--surface)]/85 shadow-[0_1px_0_rgba(21,32,43,0.03)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2.5 text-[var(--ink)]"
          >
            <span
              aria-hidden
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-foreground)] shadow-[var(--shadow-sm)]"
            >
              G
            </span>
            <span className="font-[family-name:var(--font-display)] text-xl tracking-tight">
              GatherCount
            </span>
          </Link>
          <nav className="ml-2 hidden items-center gap-1 md:flex lg:ml-6 lg:gap-1.5">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {signedIn ? (
              <Button asChild size="sm">
                <Link href="/dashboard">Open workspace</Link>
              </Button>
            ) : (
              <>
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="hidden sm:inline-flex"
                >
                  <Link href="/login">Planner login</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/login">Start planning</Link>
                </Button>
              </>
            )}
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-[var(--border)]/70 px-4 py-2 md:hidden">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>
    </>
  );
}
