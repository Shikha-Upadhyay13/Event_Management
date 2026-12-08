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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 backdrop-blur lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[var(--foreground)]">
              {userName}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{userEmail}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="secondary">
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
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
