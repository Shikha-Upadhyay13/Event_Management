"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { assertEventEditor } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { guestResponseIdSchema } from "@/lib/validations";

type ActionState = { error?: string; ok?: boolean } | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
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
