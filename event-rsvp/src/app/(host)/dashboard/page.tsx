import Link from "next/link";
import { redirect } from "next/navigation";
import { EventStatus } from "@prisma/client";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { EVENT_TYPE_LABELS } from "@/lib/ceremonies";
import { accessibleEventsWhere } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;

  const events = await prisma.event.findMany({
    where: accessibleEventsWhere(userId),
    orderBy: { updatedAt: "desc" },
    include: {
      invite: true,
      members: {
        where: { userId },
        select: { role: true },
        take: 1,
      },
      _count: { select: { ceremonies: true } },
    },
  });

  const activeEvents = events.filter(
    (event) => event.status !== EventStatus.ARCHIVED,
  );
  const archivedEvents = events.filter(
    (event) => event.status === EventStatus.ARCHIVED,
  );

  function roleLabel(event: (typeof events)[number]) {
    if (event.members[0]?.role && event.members[0].role !== "OWNER") {
      return ` · ${event.members[0].role.toLowerCase()}`;
    }
    if (event.hostId !== userId) {
      return " · shared";
    }
    return "";
  }

  function EventList({
    items,
    muted,
  }: {
    items: typeof events;
    muted?: boolean;
  }) {
    return (
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((event) => (
          <li key={event.id}>
            <Link
              href={`/events/${event.id}`}
              className={cn(
                "gc-panel-interactive block p-5",
                muted && "opacity-80",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--foreground)]">
                  {event.title}
                </h2>
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-xs font-medium tracking-wide uppercase",
                    event.status === EventStatus.ARCHIVED
                      ? "bg-[var(--surface-muted)] text-[var(--muted)]"
                      : "bg-[var(--accent-soft)] text-[var(--accent-hover)]",
                  )}
                >
                  {event.status.toLowerCase()}
                </span>
              </div>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {EVENT_TYPE_LABELS[event.eventType]} ·{" "}
                {event.city || "City not set"} · {event._count.ceremonies}{" "}
                segments
                {roleLabel(event)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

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
        <>
          <section className="space-y-4">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl">
                Active
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {activeEvents.length} event
                {activeEvents.length === 1 ? "" : "s"} in progress.
              </p>
            </div>
            {activeEvents.length === 0 ? (
              <div className="gc-panel border-dashed p-8 text-center text-sm text-[var(--muted)]">
                No active events. Create one or restore an archived event.
              </div>
            ) : (
              <EventList items={activeEvents} />
            )}
          </section>

          {archivedEvents.length > 0 ? (
            <section className="space-y-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl">
                  Archived
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Finished events kept for records. Open one to restore.
                </p>
              </div>
              <EventList items={archivedEvents} muted />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
