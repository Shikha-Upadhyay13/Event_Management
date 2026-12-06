import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const events = await prisma.event.findMany({
    where: { hostId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      invite: true,
      _count: { select: { ceremonies: true } },
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl">
            Your events
          </h1>
          <p className="text-[var(--muted)]">
            Signed in as {session.user.email}
          </p>
        </div>
        <Button asChild>
          <Link href="/events/new">New wedding</Link>
        </Button>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-10 text-center">
          <p className="text-[var(--muted)]">No weddings yet.</p>
          <Button asChild className="mt-4">
            <Link href="/events/new">Create your first wedding</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/events/${event.id}`}
                className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--accent)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-[family-name:var(--font-display)] text-xl">
                    {event.title}
                  </h2>
                  <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-xs uppercase tracking-wide text-[var(--muted)]">
                    {event.status.toLowerCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {event.city || "City not set"} · {event._count.ceremonies}{" "}
                  ceremonies
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
