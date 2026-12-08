import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/80 bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--ink)]"
          >
            GatherCount
          </Link>
          <div className="flex items-center gap-3">
            {session?.user ? (
              <Button asChild size="sm">
                <Link href="/dashboard">Open workspace</Link>
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link href="/login">Host login</Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>
    </>
  );
}
