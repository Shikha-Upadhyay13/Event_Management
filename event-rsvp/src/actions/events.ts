"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { EventMemberRole, EventStatus, EventType } from "@prisma/client";
import { auth } from "@/auth";
import {
  defaultCeremoniesForEventType,
  defaultInviteMessage,
  defaultPosterTheme,
} from "@/lib/ceremonies";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import {
  assertEventEditor,
  assertEventOwner,
  requireOwnedEvent,
} from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { createPublicToken } from "@/lib/tokens";
import {
  createEventSchema,
  updateBufferSchema,
  updateCeremonySchema,
} from "@/lib/validations";

type ActionState = { error?: string; ok?: boolean } | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function createEventAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = createEventSchema.safeParse({
      title: formData.get("title"),
      eventType: formData.get("eventType") || EventType.WEDDING,
      coupleNames: formData.get("coupleNames") || "",
      city: formData.get("city") || "",
      startsOn: formData.get("startsOn") || "",
      includeDefaults: formData.get("includeDefaults") !== "false",
    });

    if (!parsed.success) {
      return { error: "Check the event details and try again." };
    }

    const data = parsed.data;
    const startsOn = data.startsOn ? new Date(data.startsOn) : null;
    const ceremonies = defaultCeremoniesForEventType(data.eventType);

    const event = await withDbRetry(() =>
      prisma.event.create({
        data: {
          hostId: userId,
          title: data.title,
          eventType: data.eventType,
          coupleNames: data.coupleNames || null,
          city: data.city || null,
          startsOn,
          status: EventStatus.ACTIVE,
          ceremonies: data.includeDefaults
            ? {
                create: ceremonies.map((c) => ({
                  type: c.type,
                  label: c.label,
                  sortOrder: c.sortOrder,
                  startsAt: startsOn,
                })),
              }
            : undefined,
          invite: {
            create: {
              publicToken: createPublicToken(),
              message: defaultInviteMessage({
                eventType: data.eventType,
                peopleNames: data.coupleNames,
              }),
              posterTheme: defaultPosterTheme(data.eventType),
              isActive: true,
            },
          },
          members: {
            create: {
              userId,
              role: EventMemberRole.OWNER,
              invitedBy: userId,
            },
          },
        },
      }),
    );

    redirect(`/events/${event.id}`);
  } catch (error) {
    // redirect() throws; rethrow so navigation still happens
    if (
      typeof error === "object" &&
      error !== null &&
      "digest" in error &&
      typeof (error as { digest?: unknown }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    if (error instanceof Error && error.message === "Unauthorized") {
      return { error: "Please sign in again, then create the event." };
    }
    return {
      error: friendlyDbError(error, "Could not create the event. Try again."),
    };
  }
}

export async function updateBufferAction(formData: FormData) {
  try {
    const userId = await requireUserId();
    const parsed = updateBufferSchema.safeParse({
      eventId: formData.get("eventId"),
      bufferPercent: Number(formData.get("bufferPercent")),
    });

    if (!parsed.success) {
      return { error: "Buffer must be between 0 and 25%." };
    }

    await assertEventEditor(parsed.data.eventId, userId);
    await withDbRetry(() =>
      prisma.event.update({
        where: { id: parsed.data.eventId },
        data: { bufferPercent: parsed.data.bufferPercent },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not update buffer. Try again."),
    };
  }
}

export async function updateCeremonyAction(formData: FormData) {
  try {
    const userId = await requireUserId();
    const parsed = updateCeremonySchema.safeParse({
      ceremonyId: formData.get("ceremonyId"),
      eventId: formData.get("eventId"),
      label: formData.get("label") || undefined,
      venue: formData.get("venue") || "",
      startsAt: formData.get("startsAt") || "",
      endsAt: formData.get("endsAt") || "",
      hostNotes: formData.get("hostNotes") || "",
    });

    if (!parsed.success) {
      return { error: "Could not update ceremony." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    await withDbRetry(() =>
      prisma.ceremony.update({
        where: { id: parsed.data.ceremonyId },
        data: {
          ...(parsed.data.label ? { label: parsed.data.label } : {}),
          venue: parsed.data.venue || null,
          startsAt: parsed.data.startsAt
            ? new Date(parsed.data.startsAt)
            : null,
          endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
          hostNotes: parsed.data.hostNotes || null,
        },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not save ceremony. Try again."),
    };
  }
}

export async function archiveEventAction(eventId: string) {
  const userId = await requireUserId();
  await requireOwnedEvent(eventId, userId);
  await prisma.event.update({
    where: { id: eventId },
    data: { status: EventStatus.ARCHIVED },
  });
  revalidatePath("/dashboard");
  revalidatePath(`/events/${eventId}`);
}
