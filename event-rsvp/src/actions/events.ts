"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  CeremonyType,
  EventMemberRole,
  EventStatus,
  EventType,
} from "@prisma/client";
import { auth } from "@/auth";
import {
  defaultCeremoniesForEventType,
  defaultInviteMessage,
  defaultPosterTheme,
} from "@/lib/ceremonies";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { parseDateInput, validateEventDateRange } from "@/lib/event-dates";
import { parseCapacityInput } from "@/lib/capacity";
import { duplicateEventTitle } from "@/lib/event-duplicate";
import {
  canPublish,
  canUnpublish,
  inviteOpenForStatus,
} from "@/lib/event-status";
import {
  assertEventEditor,
  assertEventOwner,
  requireEventAccess,
} from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { createPublicToken } from "@/lib/tokens";
import {
  addCeremonySchema,
  ceremonyIdSchema,
  createEventSchema,
  eventIdSchema,
  reorderCeremonySchema,
  updateBufferSchema,
  updateCeremonySchema,
  updateEventDetailsSchema,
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
      endsOn: formData.get("endsOn") || "",
      includeDefaults: formData.get("includeDefaults") !== "false",
    });

    if (!parsed.success) {
      return { error: "Check the event details and try again." };
    }

    const data = parsed.data;
    const startsOn = parseDateInput(data.startsOn);
    const endsOn = parseDateInput(data.endsOn);
    const rangeError = validateEventDateRange(startsOn, endsOn);
    if (rangeError) {
      return { error: rangeError };
    }
    const ceremonies = defaultCeremoniesForEventType(data.eventType);
    const status =
      formData.get("saveAsDraft") === "true"
        ? EventStatus.DRAFT
        : EventStatus.ACTIVE;

    const event = await withDbRetry(() =>
      prisma.event.create({
        data: {
          hostId: userId,
          title: data.title,
          eventType: data.eventType,
          coupleNames: data.coupleNames || null,
          city: data.city || null,
          startsOn,
          endsOn,
          status,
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
              isActive: inviteOpenForStatus(status),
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

export async function updateEventDetailsAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = updateEventDetailsSchema.safeParse({
      eventId: formData.get("eventId"),
      title: formData.get("title"),
      coupleNames: formData.get("coupleNames") || "",
      city: formData.get("city") || "",
      startsOn: formData.get("startsOn") || "",
      endsOn: formData.get("endsOn") || "",
    });

    if (!parsed.success) {
      return { error: "Check the event details and try again." };
    }

    const access = await requireEventAccess(
      parsed.data.eventId,
      userId,
      EventMemberRole.EDITOR,
    );
    if (access.event.status === EventStatus.ARCHIVED) {
      return { error: "Restore the event before editing details." };
    }

    const startsOn = parseDateInput(parsed.data.startsOn);
    const endsOn = parseDateInput(parsed.data.endsOn);
    const rangeError = validateEventDateRange(startsOn, endsOn);
    if (rangeError) {
      return { error: rangeError };
    }

    await withDbRetry(() =>
      prisma.event.update({
        where: { id: parsed.data.eventId },
        data: {
          title: parsed.data.title,
          coupleNames: parsed.data.coupleNames || null,
          city: parsed.data.city || null,
          startsOn,
          endsOn,
        },
      }),
    );

    revalidatePath("/dashboard");
    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return { error: "Please sign in again." };
    }
    if (error instanceof Error && error.message === "Event not found") {
      return { error: "You do not have permission to edit this event." };
    }
    return {
      error: friendlyDbError(
        error,
        "Could not update event details. Try again.",
      ),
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
      capacity: formData.get("capacity") || "",
    });

    if (!parsed.success) {
      return { error: "Could not update ceremony." };
    }

    const capacity = parseCapacityInput(parsed.data.capacity);
    if (!capacity.ok) {
      return { error: capacity.error };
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
          capacity: capacity.value,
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

export async function addCeremonyAction(formData: FormData) {
  try {
    const userId = await requireUserId();
    const parsed = addCeremonySchema.safeParse({
      eventId: formData.get("eventId"),
      label: formData.get("label"),
      type: formData.get("type") || CeremonyType.CUSTOM,
    });

    if (!parsed.success) {
      return { error: "Enter a segment name." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const last = await withDbRetry(() =>
      prisma.ceremony.findFirst({
        where: { eventId: parsed.data.eventId },
        orderBy: { sortOrder: "desc" },
        select: { sortOrder: true },
      }),
    );

    await withDbRetry(() =>
      prisma.ceremony.create({
        data: {
          eventId: parsed.data.eventId,
          label: parsed.data.label,
          type: parsed.data.type,
          sortOrder: (last?.sortOrder ?? -1) + 1,
        },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not add segment. Try again."),
    };
  }
}

export async function deleteCeremonyAction(formData: FormData) {
  try {
    const userId = await requireUserId();
    const parsed = ceremonyIdSchema.safeParse({
      eventId: formData.get("eventId"),
      ceremonyId: formData.get("ceremonyId"),
    });

    if (!parsed.success) {
      return { error: "Could not remove segment." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const count = await withDbRetry(() =>
      prisma.ceremony.count({ where: { eventId: parsed.data.eventId } }),
    );
    if (count <= 1) {
      return { error: "Keep at least one segment on the event." };
    }

    const ceremony = await withDbRetry(() =>
      prisma.ceremony.findFirst({
        where: {
          id: parsed.data.ceremonyId,
          eventId: parsed.data.eventId,
        },
        select: { id: true },
      }),
    );
    if (!ceremony) {
      return { error: "Segment not found." };
    }

    await withDbRetry(() =>
      prisma.ceremony.delete({ where: { id: ceremony.id } }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not remove segment. Try again."),
    };
  }
}

export async function reorderCeremonyAction(formData: FormData) {
  try {
    const userId = await requireUserId();
    const parsed = reorderCeremonySchema.safeParse({
      eventId: formData.get("eventId"),
      ceremonyId: formData.get("ceremonyId"),
      direction: formData.get("direction"),
    });

    if (!parsed.success) {
      return { error: "Could not reorder segment." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const ceremonies = await withDbRetry(() =>
      prisma.ceremony.findMany({
        where: { eventId: parsed.data.eventId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, sortOrder: true },
      }),
    );

    const index = ceremonies.findIndex(
      (item) => item.id === parsed.data.ceremonyId,
    );
    if (index < 0) {
      return { error: "Segment not found." };
    }

    const swapWith =
      parsed.data.direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= ceremonies.length) {
      return { ok: true };
    }

    const reordered = [...ceremonies];
    const [moved] = reordered.splice(index, 1);
    if (!moved) {
      return { error: "Segment not found." };
    }
    reordered.splice(swapWith, 0, moved);

    await withDbRetry(async () => {
      await prisma.$transaction(
        reordered.map((item, sortOrder) =>
          prisma.ceremony.update({
            where: { id: item.id },
            data: { sortOrder },
          }),
        ),
      );
    });

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not reorder segment. Try again."),
    };
  }
}

export async function archiveEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = eventIdSchema.safeParse({
      eventId: formData.get("eventId"),
    });
    if (!parsed.success) {
      return { error: "Missing event." };
    }

    await assertEventOwner(parsed.data.eventId, userId);

    await withDbRetry(() =>
      prisma.$transaction([
        prisma.event.update({
          where: { id: parsed.data.eventId },
          data: { status: EventStatus.ARCHIVED },
        }),
        prisma.invite.updateMany({
          where: { eventId: parsed.data.eventId },
          data: { isActive: false },
        }),
      ]),
    );

    revalidatePath("/dashboard");
    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not archive the event. Try again."),
    };
  }
}

export async function unarchiveEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = eventIdSchema.safeParse({
      eventId: formData.get("eventId"),
    });
    if (!parsed.success) {
      return { error: "Missing event." };
    }

    await assertEventOwner(parsed.data.eventId, userId);

    await withDbRetry(() =>
      prisma.$transaction([
        prisma.event.update({
          where: { id: parsed.data.eventId },
          data: { status: EventStatus.ACTIVE },
        }),
        prisma.invite.updateMany({
          where: { eventId: parsed.data.eventId },
          data: { isActive: true },
        }),
      ]),
    );

    revalidatePath("/dashboard");
    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(
        error,
        "Could not restore the event. Try again.",
      ),
    };
  }
}

async function setEventPublished(formData: FormData, publish: boolean) {
  const userId = await requireUserId();
  const parsed = eventIdSchema.safeParse({
    eventId: formData.get("eventId"),
  });
  if (!parsed.success) {
    return { error: "Missing event." };
  }

  const access = await requireEventAccess(
    parsed.data.eventId,
    userId,
    EventMemberRole.EDITOR,
  );
  const current = access.event.status;
  if (current === EventStatus.ARCHIVED) {
    return { error: "Restore the event first." };
  }
  if (publish ? !canPublish(current) : !canUnpublish(current)) {
    return { ok: true };
  }

  const next = publish ? EventStatus.ACTIVE : EventStatus.DRAFT;
  await withDbRetry(() =>
    prisma.$transaction([
      prisma.event.update({
        where: { id: parsed.data.eventId },
        data: { status: next },
      }),
      prisma.invite.updateMany({
        where: { eventId: parsed.data.eventId },
        data: { isActive: inviteOpenForStatus(next) },
      }),
    ]),
  );

  revalidatePath("/dashboard");
  revalidatePath(`/events/${parsed.data.eventId}`);
  revalidatePath(`/events/${parsed.data.eventId}/invite`);
  return { ok: true };
}

function isRedirectError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

/**
 * Copy an event's structure (details, segments, invite wording and poster)
 * into a new draft owned by the caller. Guests, replies, vendor pins, team
 * members, dates, and the reply-by deadline are intentionally not copied.
 */
export async function duplicateEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = eventIdSchema.safeParse({
      eventId: formData.get("eventId"),
    });
    if (!parsed.success) {
      return { error: "Missing event." };
    }

    const access = await requireEventAccess(
      parsed.data.eventId,
      userId,
      EventMemberRole.EDITOR,
    );
    const source = access.event;

    const copy = await withDbRetry(() =>
      prisma.event.create({
        data: {
          hostId: userId,
          title: duplicateEventTitle(source.title),
          eventType: source.eventType,
          coupleNames: source.coupleNames,
          city: source.city,
          timezone: source.timezone,
          bufferPercent: source.bufferPercent,
          status: EventStatus.DRAFT,
          ceremonies: {
            create: source.ceremonies.map((c) => ({
              type: c.type,
              label: c.label,
              venue: c.venue,
              hostNotes: c.hostNotes,
              capacity: c.capacity,
              sortOrder: c.sortOrder,
            })),
          },
          invite: {
            create: {
              publicToken: createPublicToken(),
              message: source.invite?.message ?? null,
              posterTheme:
                source.invite?.posterTheme ??
                defaultPosterTheme(source.eventType),
              posterImage: source.invite?.posterImage ?? null,
              posterMimeType: source.invite?.posterMimeType ?? null,
              maxPartySize: source.invite?.maxPartySize ?? null,
              isActive: false,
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
        select: { id: true },
      }),
    );

    revalidatePath("/dashboard");
    redirect(`/events/${copy.id}`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    if (error instanceof Error && error.message === "Unauthorized") {
      return { error: "Please sign in again." };
    }
    if (error instanceof Error && error.message === "Event not found") {
      return { error: "You do not have permission to copy this event." };
    }
    return {
      error: friendlyDbError(error, "Could not duplicate the event. Try again."),
    };
  }
}

function publishError(error: unknown, fallback: string): ActionState {
  if (error instanceof Error && error.message === "Unauthorized") {
    return { error: "Please sign in again." };
  }
  if (error instanceof Error && error.message === "Event not found") {
    return { error: "You do not have permission to change this event." };
  }
  return { error: friendlyDbError(error, fallback) };
}

export async function publishEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    return await setEventPublished(formData, true);
  } catch (error) {
    return publishError(error, "Could not publish the event. Try again.");
  }
}

export async function unpublishEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    return await setEventPublished(formData, false);
  } catch (error) {
    return publishError(error, "Could not move the event to draft. Try again.");
  }
}
