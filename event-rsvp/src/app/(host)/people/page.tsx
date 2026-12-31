import Link from "next/link";
import { auth } from "@/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { responseMatchesQuery } from "@/lib/guest-nudge";
import { accessibleEventsWhere } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";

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
    },
    include: {
      invite: { include: { event: { select: { id: true, title: true } } } },
    },
    orderBy: { updatedAt: "desc" },
    ...(q ? {} : { take: 100 }),
  });
  const visible = (
    q
      ? responses.filter((response) => responseMatchesQuery(response, q))
      : responses
  ).slice(0, 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          People
        </h1>
        <p className="text-[var(--muted)]">
          Households that replied to your invites.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        action="/people"
        method="get"
      >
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
            className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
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

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
          No matching households. Share an invite from an event.
        </p>
      ) : (
        <ul className="gc-panel divide-y divide-[var(--border)] overflow-hidden">
          {visible.map((response) => (
            <li
              key={response.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors hover:bg-[var(--surface-hover)]"
            >
              <div>
                <Link
                  href={`/people/${response.id}`}
                  className="font-medium hover:underline"
                >
                  {response.respondentName}
                </Link>
                <p className="text-[var(--muted)]">
                  {response.partySize}{" "}
                  {response.partySize === 1 ? "person" : "people"}
                  {response.phone ? ` · ${response.phone}` : ""}
                  {" · "}
                  updated {response.updatedAt.toLocaleDateString("en-IN")}
                </p>
              </div>
              <Link
                href={`/events/${response.invite.event.id}`}
                className="text-[var(--accent)] hover:underline"
              >
                {response.invite.event.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
