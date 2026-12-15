import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { absoluteUrl } from "@/lib/absolute-url";
import { guestWhatsAppNudgeHref } from "@/lib/guest-nudge";
import { prisma } from "@/lib/prisma";

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { id } = await params;
  const response = await prisma.guestResponse.findFirst({
    where: {
      id,
      invite: {
        event: {
          OR: [
            { hostId: session.user.id },
            { members: { some: { userId: session.user.id } } },
          ],
        },
      },
    },
    include: {
      attendances: {
        include: { ceremony: true },
      },
      invite: {
        include: {
          event: {
            select: { id: true, title: true, coupleNames: true, city: true },
          },
        },
      },
    },
  });

  if (!response) {
    notFound();
  }

  const event = response.invite.event;
  const inviteUrl = await absoluteUrl(`/i/${response.invite.publicToken}`);
  const whatsappHref = guestWhatsAppNudgeHref({
    phone: response.phone,
    respondentName: response.respondentName,
    eventTitle: event.title,
    inviteUrl,
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm text-[var(--muted)]">
          <Link href="/people" className="hover:underline">
            People
          </Link>{" "}
          / {response.respondentName}
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl">
          {response.respondentName}
        </h1>
        <p className="text-[var(--muted)]">
          {response.partySize}{" "}
          {response.partySize === 1 ? "person" : "people"}
          {response.phone ? ` · ${response.phone}` : ""}
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2 text-sm">
        <p>
          <span className="text-[var(--muted)]">Event:</span>{" "}
          <Link
            href={`/events/${event.id}`}
            className="text-[var(--accent)] hover:underline"
          >
            {event.title}
          </Link>
        </p>
        <p>
          <span className="text-[var(--muted)]">Last updated:</span>{" "}
          {response.updatedAt.toLocaleString("en-IN")}
        </p>
        {response.notes && (
          <p>
            <span className="text-[var(--muted)]">Notes:</span> {response.notes}
          </p>
        )}
      </div>

      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Ceremonies
        </h2>
        <ul className="mt-3 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {response.attendances
            .slice()
            .sort((a, b) => a.ceremony.sortOrder - b.ceremony.sortOrder)
            .map((attendance) => (
              <li key={attendance.id} className="px-4 py-3 text-sm">
                <p className="font-medium">{attendance.ceremony.label}</p>
                <p className="text-[var(--muted)]">
                  {attendance.attending}
                  {attendance.attending === "YES" && attendance.mealPreference
                    ? ` · ${attendance.mealPreference}`
                    : ""}
                  {attendance.allergyNote
                    ? ` · allergy: ${attendance.allergyNote}`
                    : ""}
                </p>
              </li>
            ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-3">
        {whatsappHref ? (
          <Button asChild>
            <a href={whatsappHref} target="_blank" rel="noreferrer">
              WhatsApp nudge
            </a>
          </Button>
        ) : (
          <p className="w-full text-sm text-[var(--muted)]">
            Add a phone on the guest reply to send a WhatsApp check-in.
          </p>
        )}
        <Button asChild variant="secondary">
          <Link href={`/events/${event.id}`}>Open event</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/people">Back to people</Link>
        </Button>
      </div>
    </div>
  );
}
