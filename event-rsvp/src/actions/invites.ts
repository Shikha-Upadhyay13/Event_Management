"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { assertEventOwner } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { createPublicToken } from "@/lib/tokens";
import { updateInviteSchema } from "@/lib/validations";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function updateInviteAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = updateInviteSchema.safeParse({
    eventId: formData.get("eventId"),
    message: formData.get("message") || "",
    posterTheme: formData.get("posterTheme"),
    isActive: formData.get("isActive") === "true",
  });

  if (!parsed.success) {
    return { error: "Could not update invite." };
  }

  await assertEventOwner(parsed.data.eventId, userId);

  await prisma.invite.update({
    where: { eventId: parsed.data.eventId },
    data: {
      message: parsed.data.message || null,
      posterTheme: parsed.data.posterTheme,
      isActive: parsed.data.isActive ?? true,
    },
  });

  revalidatePath(`/events/${parsed.data.eventId}`);
  revalidatePath(`/events/${parsed.data.eventId}/invite`);
  return { ok: true };
}

export async function rotateInviteTokenAction(eventId: string) {
  const userId = await requireUserId();
  await assertEventOwner(eventId, userId);

  await prisma.invite.update({
    where: { eventId },
    data: { publicToken: createPublicToken() },
  });

  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/invite`);
  return { ok: true };
}
