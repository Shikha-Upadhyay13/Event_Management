import Link from "next/link";
import { auth } from "@/auth";
import { EmptyState } from "@/components/host/empty-state";
import { HostPageHeader } from "@/components/host/host-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accessibleEventsWhere } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; eventId?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const eventId = params.eventId?.trim() || undefined;
  const accessWhere = accessibleEventsWhere(session.user.id);

  const events = await prisma.event.findMany({
    where: accessWhere,
    select: { id: true, title: true },
    orderBy: { updatedAt: "desc" },
  });

  const responses = await prisma.guestResponse.findMany({
    where: {
      invite: {
        event: {
          ...accessWhere,
          ...(eventId ? { id: eventId } : {}),
        },
      },
      ...(q
        ? {
            OR: [
              { respondentName: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      invite: { include: { event: { select: { id: true, title: true } } } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <HostPageHeader
        eyebrow="Guest households"
        title="People"
        description="Households that replied to your invites — open one to review attendance and meals."
      />

      <form className="gc-filter-bar flex flex-wrap items-end gap-3 p-4 sm:p-5" method="get">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="q" className="text-sm text-[var(--muted)]">
            Search name or phone
          </label>
          <Input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Priya or 98…"
            className="mt-1.5"
          />
        </div>
        <div className="min-w-[12rem]">
          <label htmlFor="eventId" className="text-sm text-[var(--muted)]">
            Event
          </label>
          <select
            id="eventId"
            name="eventId"
            defaultValue={eventId ?? ""}
            className="mt-1.5 flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
          >
            <option value="">All events</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      {responses.length === 0 ? (
        <EmptyState
          title={q || eventId ? "No matching households" : "No replies yet"}
          description={
            q || eventId
              ? "Try another name, phone, or clear the event filter."
              : "Share an invite from an event and household replies will land here."
          }
          action={
            <Button asChild variant="secondary">
              <Link href="/dashboard">Open events</Link>
            </Button>
          }
        />
      ) : (
        <ul className="gc-panel divide-y divide-[var(--border)]/80 overflow-hidden">
          {responses.map((response) => (
            <li key={response.id}>
              <Link
                href={`/people/${response.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm transition-colors hover:bg-[var(--surface-hover)] sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="gc-avatar h-10 w-10 shrink-0 text-sm">
                    {initials(response.respondentName)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--foreground)]">
                      {response.respondentName}
                    </p>
                    <p className="mt-0.5 text-[var(--muted)]">
                      {response.partySize}{" "}
                      {response.partySize === 1 ? "person" : "people"}
                      {response.phone ? ` · ${response.phone}` : ""}
                      {" · "}
                      updated {response.updatedAt.toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-hover)]">
                  {response.invite.event.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
