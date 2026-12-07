import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { AppSidebar } from "@/components/host/app-sidebar";
import { Button } from "@/components/ui/button";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

export default async function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.twoFactorVerified && session.user.id) {
    const gated = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { twoFactorEnabled: true },
      }),
    );
    if (gated?.twoFactorEnabled) {
      redirect("/login/2fa");
    }
  }

  return (
    <div className="min-h-screen lg:flex">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 backdrop-blur lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[var(--foreground)]">
              {session.user.name || "Host workspace"}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">
              {session.user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link href="/events/new" prefetch>
                New event
              </Link>
            </Button>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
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
