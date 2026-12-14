import Link from "next/link";
import { redirect } from "next/navigation";
import { EventStatus, Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EVENT_TYPE_LABELS } from "@/lib/ceremonies";
import { accessibleEventsWhere } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

function formatEventDate(value: Date | null) {
  if (!value) return null;
  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;
  const params = await searchParams;
  const q = params.q?.trim() ?? "";

  const accessWhere = accessibleEventsWhere(userId);
  const where: Prisma.EventWhereInput = {
    AND: [
      accessWhere,
      ...(q
        ? [
            {
              OR: [
                { title: { contains: q, mode: "insensitive" as const } },
                { city: { contains: q, mode: "insensitive" as const } },
                {
                  coupleNames: { contains: q, mode: "insensitive" as const },
                },
              ],
            },
          ]
        : []),
    ],
  };

  const events = await prisma.event.findMany({
    where,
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
        {items.map((event) => {
          const dateLabel = formatEventDate(event.startsOn);
          const subtitle = [event.coupleNames, event.city]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={event.id}>
              <Link
                href={`/events/${event.id}`}
                className={cn(
                  "gc-panel-interactive block p-5 pl-6",
                  muted && "opacity-80",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-hover)] uppercase">
                      {EVENT_TYPE_LABELS[event.eventType]}
                      {roleLabel(event)}
                    </p>
                    <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--foreground)]">
                      {event.title}
                    </h2>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold tracking-wide uppercase",
                      event.status === EventStatus.ARCHIVED
                        ? "bg-[var(--surface-muted)] text-[var(--muted)]"
                        : "bg-[var(--accent-soft)] text-[var(--accent-hover)]",
                    )}
                  >
                    {event.status.toLowerCase()}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[var(--muted)]">
                  {subtitle || "Names and city not set"}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border)]/70 pt-3 text-xs text-[var(--muted)]">
                  <span>
                    {event._count.ceremonies}{" "}
                    {event._count.ceremonies === 1 ? "segment" : "segments"}
                  </span>
                  {dateLabel ? (
                    <>
                      <span aria-hidden>·</span>
                      <span>{dateLabel}</span>
                    </>
                  ) : null}
                  {event.invite?.isActive ? (
                    <>
                      <span aria-hidden>·</span>
                      <span className="text-[var(--accent-hover)]">
                        Invite open
                      </span>
                    </>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-[calc(var(--radius)+0.35rem)] border border-[var(--border)]/80 bg-[var(--surface)]/80 p-6 shadow-[var(--shadow-sm)] sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 h-44 w-44 rounded-full bg-[var(--hero-glow)] blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-8 h-40 w-40 rounded-full bg-[var(--warm-glow)] blur-2xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-hover)] uppercase">
              Host workspace
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl tracking-tight sm:text-4xl">
              Your events
            </h1>
            <p className="mt-2 text-[var(--muted)]">
              Weddings, birthdays, or corporate gatherings — share an invite and
              watch catering counts fill in.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/events/new">New event</Link>
          </Button>
        </div>
      </div>

      <form
        className="gc-panel flex flex-wrap items-end gap-3 p-4 sm:p-5"
        method="get"
      >
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="q" className="text-sm text-[var(--muted)]">
            Search title, city, or names
          </label>
          <Input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Delhi, Ananya, birthday…"
            className="mt-1.5"
          />
        </div>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
        {q ? (
          <Button asChild variant="ghost">
            <Link href="/dashboard">Clear</Link>
          </Button>
        ) : null}
      </form>

      {events.length === 0 ? (
        <div className="gc-panel border-dashed p-10 text-center">
          {q ? (
            <>
              <p className="font-[family-name:var(--font-display)] text-xl">
                No matching events
              </p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Nothing matched “{q}”. Try another title, city, or couple name.
              </p>
              <Button asChild className="mt-5" variant="secondary">
                <Link href="/dashboard">Clear search</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="font-[family-name:var(--font-display)] text-xl">
                No events yet
              </p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Start with a template, an invite link, and a catering sheet.
              </p>
              <Button asChild className="mt-5">
                <Link href="/events/new">Create your first event</Link>
              </Button>
            </>
          )}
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
                {activeEvents.length === 1 ? "" : "s"}
                {q ? " matching your search" : " in progress"}.
              </p>
            </div>
            {activeEvents.length === 0 ? (
              <div className="gc-panel border-dashed p-8 text-center text-sm text-[var(--muted)]">
                {q
                  ? "No active events match this search."
                  : "No active events. Create one or restore an archived event."}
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
