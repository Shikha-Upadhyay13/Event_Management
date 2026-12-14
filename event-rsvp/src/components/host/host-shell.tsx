"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/host/app-sidebar";
import { Button } from "@/components/ui/button";

export function HostShell({
  children,
  userName,
  userEmail,
  signOutAction,
}: {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const isSettings = pathname.startsWith("/settings");

  if (isSettings) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <div className="min-h-screen lg:flex">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)]/80 bg-[var(--surface)]/80 px-4 shadow-[0_1px_0_rgba(21,32,43,0.03)] backdrop-blur-xl lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-[var(--foreground)]">
              {userName}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{userEmail}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm">
              <Link href="/events/new" prefetch>
                New event
              </Link>
            </Button>
            <form action={signOutAction}>
              <Button type="submit" size="sm" variant="ghost">
                Sign out
              </Button>
            </form>
          </div>
        </header>
        <main className="gc-page-enter relative flex-1 px-4 py-6 lg:px-8 lg:py-9">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-48 bg-[radial-gradient(ellipse_at_top,var(--hero-glow),transparent_68%)]"
          />
          {children}
        </main>
      </div>
    </div>
  );
}
