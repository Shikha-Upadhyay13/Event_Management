"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { saveInvitePoster } from "@/lib/gemini-poster";
import { parseDateInput } from "@/lib/event-dates";
import { repliesBlockedReason } from "@/lib/event-status";
import { parseMaxPartySize } from "@/lib/party-size";
import { validateReplyBy } from "@/lib/reply-deadline";
import { assertEventEditor, assertEventOwner } from "@/lib/ownership";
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
  try {
    const userId = await requireUserId();
    const parsed = updateInviteSchema.safeParse({
      eventId: formData.get("eventId"),
      message: formData.get("message") || "",
      posterTheme: formData.get("posterTheme"),
      isActive: formData.get("isActive") === "true",
      replyBy: formData.get("replyBy") || "",
      maxPartySize: formData.get("maxPartySize") || "",
    });

    if (!parsed.success) {
      return { error: "Could not update invite." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const replyBy = parseDateInput(parsed.data.replyBy);
    const event = await withDbRetry(() =>
      prisma.event.findUnique({
        where: { id: parsed.data.eventId },
        select: { status: true, startsOn: true },
      }),
    );
    if (parsed.data.isActive) {
      const blocked = event ? repliesBlockedReason(event.status) : null;
      if (blocked) {
        return { error: blocked };
      }
    }
    const replyByError = validateReplyBy(replyBy, event?.startsOn ?? null);
    if (replyByError) {
      return { error: replyByError };
    }

    const maxParty = parseMaxPartySize(parsed.data.maxPartySize);
    if (!maxParty.ok) {
      return { error: maxParty.error };
    }

    await withDbRetry(() =>
      prisma.invite.update({
        where: { eventId: parsed.data.eventId },
        data: {
          message: parsed.data.message || null,
          posterTheme: parsed.data.posterTheme,
          isActive: parsed.data.isActive ?? true,
          replyBy,
          maxPartySize: maxParty.value,
        },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    revalidatePath(`/events/${parsed.data.eventId}/invite`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not save invite. Try again."),
    };
  }
}

export async function rotateInviteTokenAction(eventId: string) {
  try {
    const userId = await requireUserId();
    await assertEventOwner(eventId, userId);

    await withDbRetry(() =>
      prisma.invite.update({
        where: { eventId },
        data: { publicToken: createPublicToken() },
      }),
    );

    revalidatePath(`/events/${eventId}`);
    revalidatePath(`/events/${eventId}/invite`);
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not rotate link. Try again."),
    };
  }
}

export async function generatePosterAction(eventId: string) {
  try {
    const userId = await requireUserId();
    if (!process.env.GEMINI_API_KEY) {
      return {
        error: "Add GEMINI_API_KEY to generate AI posters.",
      };
    }

    await saveInvitePoster(eventId, userId);
    revalidatePath(`/events/${eventId}`);
    revalidatePath(`/events/${eventId}/invite`);
    return { ok: true as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      error: friendlyDbError(
        error,
        message.includes("Gemini")
          ? message
          : "Could not generate poster. Try again.",
      ),
    };
  }
}
