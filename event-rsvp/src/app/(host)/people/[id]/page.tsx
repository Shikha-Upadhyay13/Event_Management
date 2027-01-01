import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EventMemberRole } from "@prisma/client";
import { auth } from "@/auth";
import { DeleteGuestResponseButton } from "@/components/host/delete-guest-response-button";
import { GuestAttendancesForm } from "@/components/host/guest-attendances-form";
import { GuestContactForm } from "@/components/host/guest-contact-form";
import { Button } from "@/components/ui/button";
import { absoluteUrl } from "@/lib/absolute-url";
import {
  guestWhatsAppNudgeHref,
  unansweredCeremonyIds,
} from "@/lib/guest-nudge";
import { replyDeadlineReminderLine } from "@/lib/reply-deadline";
import { getEventAccess, roleAtLeast } from "@/lib/ownership";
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
            select: {
              id: true,
              title: true,
              coupleNames: true,
              city: true,
              status: true,
              ceremonies: {
                select: { id: true, label: true, sortOrder: true },
                orderBy: { sortOrder: "asc" },
              },
            },
          },
        },
      },
    },
  });

  if (!response) {
    notFound();
  }

  const event = response.invite.event;
  const access = await getEventAccess(event.id, session.user.id);
  const canEdit =
    Boolean(access) &&
    roleAtLeast(access!.role, EventMemberRole.EDITOR) &&
    event.status !== "ARCHIVED";
  const inviteUrl = await absoluteUrl(`/i/${response.invite.publicToken}`);
  const whatsappHref = guestWhatsAppNudgeHref({
    phone: response.phone,
    respondentName: response.respondentName,
    eventTitle: event.title,
    inviteUrl,
    replyByLine: replyDeadlineReminderLine(response.invite.replyBy),
    missingSegmentLabels: unansweredCeremonyIds(
      response.attendances,
      event.ceremonies.map((ceremony) => ceremony.id),
    ).map(
      (ceremonyId) =>
        event.ceremonies.find((ceremony) => ceremony.id === ceremonyId)
          ?.label ?? "Ceremony",
    ),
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
        {response.notes ? (
          <p>
            <span className="text-[var(--muted)]">Notes:</span> {response.notes}
          </p>
        ) : null}
      </div>

      {canEdit ? (
        <GuestContactForm
          responseId={response.id}
          respondentName={response.respondentName}
          phone={response.phone}
          partySize={response.partySize}
          notes={response.notes}
        />
      ) : null}

      {canEdit ? (
        <GuestAttendancesForm
          responseId={response.id}
          ceremonies={event.ceremonies}
          initialAttendances={response.attendances.map((attendance) => ({
            ceremonyId: attendance.ceremonyId,
            attending: attendance.attending,
            mealPreference: attendance.mealPreference,
            allergyNote: attendance.allergyNote,
          }))}
        />
      ) : (
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Ceremonies
          </h2>
          <ul className="mt-3 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {event.ceremonies.map((ceremony) => {
              const attendance = response.attendances.find(
                (row) => row.ceremonyId === ceremony.id,
              );
              return (
                <li key={ceremony.id} className="px-4 py-3 text-sm">
                  <p className="font-medium">{ceremony.label}</p>
                  <p className="text-[var(--muted)]">
                    {attendance
                      ? `${attendance.attending}${
                          attendance.attending === "YES" &&
                          attendance.mealPreference
                            ? ` · ${attendance.mealPreference}`
                            : ""
                        }${
                          attendance.allergyNote
                            ? ` · allergy: ${attendance.allergyNote}`
                            : ""
                        }`
                      : "No answer"}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-3">
        {whatsappHref ? (
          <Button asChild>
            <a href={whatsappHref} target="_blank" rel="noreferrer">
              WhatsApp nudge
            </a>
          </Button>
        ) : (
          <p className="w-full text-sm text-[var(--muted)]">
            {canEdit
              ? "Save a phone above to enable WhatsApp check-in."
              : "No usable phone on this reply for WhatsApp check-in."}
          </p>
        )}
        <Button asChild variant="secondary">
          <Link href={`/events/${event.id}`}>Open event</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/people">Back to people</Link>
        </Button>
        {canEdit ? (
          <DeleteGuestResponseButton
            responseId={response.id}
            respondentName={response.respondentName}
            redirectTo="/people"
            size="default"
          />
        ) : null}
      </div>
    </div>
  );
}
