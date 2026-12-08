import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { EVENT_TYPE_LABELS } from "@/lib/ceremonies";
import { accessibleEventsWhere } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const events = await prisma.event.findMany({
    where: accessibleEventsWhere(session.user.id),
    orderBy: { createdAt: "desc" },
    include: {
      invite: true,
      members: {
        where: { userId: session.user.id },
        select: { role: true },
        take: 1,
      },
      _count: { select: { ceremonies: true } },
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
            Your events
          </h1>
          <p className="mt-1 text-[var(--muted)]">
            Weddings, birthdays, or corporate gatherings — share an invite and
            watch catering counts fill in.
          </p>
        </div>
        <Button asChild>
          <Link href="/events/new">New event</Link>
        </Button>
      </div>

      {events.length === 0 ? (
        <div className="gc-panel border-dashed p-10 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl">
            No events yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Start with a template, an invite link, and a catering sheet.
          </p>
          <Button asChild className="mt-5">
            <Link href="/events/new">Create your first event</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/events/${event.id}`}
                className="gc-panel-interactive block p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--foreground)]">
                    {event.title}
                  </h2>
                  <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-[var(--accent-hover)]">
                    {event.status.toLowerCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {EVENT_TYPE_LABELS[event.eventType]} ·{" "}
                  {event.city || "City not set"} · {event._count.ceremonies}{" "}
                  segments
                  {event.members[0]?.role && event.members[0].role !== "OWNER"
                    ? ` · ${event.members[0].role.toLowerCase()}`
                    : event.hostId !== session.user.id
                      ? " · shared"
                      : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
