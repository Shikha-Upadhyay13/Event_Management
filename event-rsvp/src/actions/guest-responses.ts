"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { assertEventEditor } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import {
  guestResponseIdSchema,
  updateGuestResponseSchema,
} from "@/lib/validations";

type ActionState = { error?: string; ok?: boolean; message?: string } | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function updateGuestResponseAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = updateGuestResponseSchema.safeParse({
      responseId: formData.get("responseId"),
      respondentName: formData.get("respondentName"),
      phone: formData.get("phone") ?? "",
      partySize: formData.get("partySize"),
      notes: formData.get("notes") ?? "",
    });
    if (!parsed.success) {
      return { error: "Check the name, phone, and party size." };
    }

    const response = await withDbRetry(() =>
      prisma.guestResponse.findUnique({
        where: { id: parsed.data.responseId },
        select: {
          id: true,
          inviteId: true,
          invite: {
            select: {
              eventId: true,
              event: { select: { status: true } },
            },
          },
        },
      }),
    );

    if (!response) {
      return { error: "Reply not found." };
    }

    const eventId = response.invite.eventId;
    await assertEventEditor(eventId, userId);

    if (response.invite.event.status === "ARCHIVED") {
      return { error: "Restore the event before editing replies." };
    }

    const phone = parsed.data.phone?.trim() || null;
    if (phone) {
      const conflict = await withDbRetry(() =>
        prisma.guestResponse.findFirst({
          where: {
            inviteId: response.inviteId,
            phone,
            NOT: { id: response.id },
          },
          select: { id: true, respondentName: true },
        }),
      );
      if (conflict) {
        return {
          error: `That phone is already used by ${conflict.respondentName}.`,
        };
      }
    }

    await withDbRetry(() =>
      prisma.guestResponse.update({
        where: { id: response.id },
        data: {
          respondentName: parsed.data.respondentName,
          phone,
          partySize: parsed.data.partySize,
          notes: parsed.data.notes?.trim() || null,
        },
      }),
    );

    revalidatePath(`/events/${eventId}`);
    revalidatePath("/people");
    revalidatePath(`/people/${response.id}`);
    return { ok: true, message: "Contact details saved" };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not save contact details. Try again."),
    };
  }
}

export async function deleteGuestResponseAction(
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = guestResponseIdSchema.safeParse({
      responseId: formData.get("responseId"),
      redirectTo: formData.get("redirectTo") || "",
    });
    if (!parsed.success) {
      return { error: "Could not delete that reply." };
    }

    const response = await withDbRetry(() =>
      prisma.guestResponse.findUnique({
        where: { id: parsed.data.responseId },
        select: {
          id: true,
          respondentName: true,
          invite: {
            select: {
              eventId: true,
              event: { select: { status: true } },
            },
          },
        },
      }),
    );

    if (!response) {
      return { error: "Reply not found." };
    }

    const eventId = response.invite.eventId;
    await assertEventEditor(eventId, userId);

    if (response.invite.event.status === "ARCHIVED") {
      return { error: "Restore the event before deleting replies." };
    }

    await withDbRetry(() =>
      prisma.guestResponse.delete({ where: { id: response.id } }),
    );

    revalidatePath(`/events/${eventId}`);
    revalidatePath("/people");
    revalidatePath(`/people/${response.id}`);
    revalidatePath("/dashboard");

    const redirectTo = parsed.data.redirectTo?.trim();
    if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
      redirect(redirectTo);
    }

    return { ok: true };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    return {
      error: friendlyDbError(error, "Could not delete reply. Try again."),
    };
  }
}
