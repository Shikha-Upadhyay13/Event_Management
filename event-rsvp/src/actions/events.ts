"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { EventStatus } from "@prisma/client";
import { auth } from "@/auth";
import { DEFAULT_WEDDING_CEREMONIES } from "@/lib/ceremonies";
import { assertEventOwner, requireOwnedEvent } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { createPublicToken } from "@/lib/tokens";
import {
  createEventSchema,
  updateBufferSchema,
  updateCeremonySchema,
} from "@/lib/validations";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function createEventAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = createEventSchema.safeParse({
    title: formData.get("title"),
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

  const event = await prisma.event.create({
    data: {
      hostId: userId,
      title: data.title,
      coupleNames: data.coupleNames || null,
      city: data.city || null,
      startsOn,
      status: EventStatus.ACTIVE,
      ceremonies: data.includeDefaults
        ? {
            create: DEFAULT_WEDDING_CEREMONIES.map((c) => ({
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
          message:
            data.coupleNames
              ? `You are invited to celebrate ${data.coupleNames}.`
              : "You are invited. Please tell us if you can join, and what your household prefers to eat.",
          posterTheme: "marigold",
          isActive: true,
        },
      },
    },
  });

  redirect(`/events/${event.id}`);
}

export async function updateBufferAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = updateBufferSchema.safeParse({
    eventId: formData.get("eventId"),
    bufferPercent: Number(formData.get("bufferPercent")),
  });

  if (!parsed.success) {
    return { error: "Buffer must be between 0 and 25%." };
  }

  await assertEventOwner(parsed.data.eventId, userId);
  await prisma.event.update({
    where: { id: parsed.data.eventId },
    data: { bufferPercent: parsed.data.bufferPercent },
  });

  revalidatePath(`/events/${parsed.data.eventId}`);
  return { ok: true };
}

export async function updateCeremonyAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = updateCeremonySchema.safeParse({
    ceremonyId: formData.get("ceremonyId"),
    eventId: formData.get("eventId"),
    label: formData.get("label") || undefined,
    venue: formData.get("venue") || "",
    startsAt: formData.get("startsAt") || "",
  });

  if (!parsed.success) {
    return { error: "Could not update ceremony." };
  }

  await assertEventOwner(parsed.data.eventId, userId);

  await prisma.ceremony.update({
    where: { id: parsed.data.ceremonyId },
    data: {
      ...(parsed.data.label ? { label: parsed.data.label } : {}),
      venue: parsed.data.venue || null,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
    },
  });

  revalidatePath(`/events/${parsed.data.eventId}`);
  return { ok: true };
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
