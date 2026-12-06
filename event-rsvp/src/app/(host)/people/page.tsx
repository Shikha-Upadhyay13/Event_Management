import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function PeoplePage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const responses = await prisma.guestResponse.findMany({
    where: { invite: { event: { hostId: session.user.id } } },
    include: {
      invite: { include: { event: { select: { id: true, title: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          People
        </h1>
        <p className="text-[var(--muted)]">
          Households that replied to your invites. Vendor profiles come later.
        </p>
      </div>

      {responses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
          No guest replies yet. Share an invite from an event.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {responses.map((response) => (
            <li key={response.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{response.respondentName}</p>
                <p className="text-[var(--muted)]">
                  {response.partySize}{" "}
                  {response.partySize === 1 ? "person" : "people"}
                  {response.phone ? ` · ${response.phone}` : ""}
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
