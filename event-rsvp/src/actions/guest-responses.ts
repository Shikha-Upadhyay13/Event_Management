"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { assertEventEditor } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import {
  createGuestResponseSchema,
  guestResponseIdSchema,
  updateGuestAttendancesSchema,
  updateGuestResponseSchema,
} from "@/lib/validations";

type ActionState = {
  error?: string;
  ok?: boolean;
  message?: string;
  responseId?: string;
} | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function createGuestResponseAction(
  input: unknown,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = createGuestResponseSchema.safeParse(input);
    if (!parsed.success) {
      return { error: "Check the household details and attendance choices." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const event = await withDbRetry(() =>
      prisma.event.findUnique({
        where: { id: parsed.data.eventId },
        select: {
          id: true,
          status: true,
          invite: { select: { id: true } },
          ceremonies: { select: { id: true }, orderBy: { sortOrder: "asc" } },
        },
      }),
    );

    if (!event) {
      return { error: "Event not found." };
    }
    if (event.status === "ARCHIVED") {
      return { error: "Restore the event before adding replies." };
    }
    if (!event.invite) {
      return { error: "Create an invite for this event first." };
    }
    if (event.ceremonies.length === 0) {
      return { error: "Add at least one segment before recording replies." };
    }

    const ceremonyIds = new Set(event.ceremonies.map((ceremony) => ceremony.id));
    for (const attendance of parsed.data.attendances) {
      if (!ceremonyIds.has(attendance.ceremonyId)) {
        return { error: "One of the segments is not on this event." };
      }
      if (attendance.attending === "YES" && !attendance.mealPreference) {
        return {
          error: "Choose a meal preference for each segment marked Coming.",
        };
      }
    }

    const phone = parsed.data.phone?.trim() || null;
    if (phone) {
      const conflict = await withDbRetry(() =>
        prisma.guestResponse.findFirst({
          where: { inviteId: event.invite!.id, phone },
          select: { id: true, respondentName: true },
        }),
      );
      if (conflict) {
        return {
          error: `That phone is already used by ${conflict.respondentName}.`,
        };
      }
    }

    const created = await withDbRetry(() =>
      prisma.guestResponse.create({
        data: {
          inviteId: event.invite!.id,
          respondentName: parsed.data.respondentName,
          phone,
          partySize: parsed.data.partySize,
          notes: parsed.data.notes?.trim() || null,
          attendances: {
            create: parsed.data.attendances.map((attendance) => ({
              ceremonyId: attendance.ceremonyId,
              attending: attendance.attending,
              mealPreference:
                attendance.attending === "YES"
                  ? (attendance.mealPreference ?? null)
                  : null,
              allergyNote:
                attendance.attending === "YES"
                  ? attendance.allergyNote?.trim() || null
                  : null,
            })),
          },
        },
        select: { id: true },
      }),
    );

    revalidatePath(`/events/${event.id}`);
    revalidatePath("/people");
    revalidatePath(`/people/${created.id}`);
    return {
      ok: true,
      message: "Household reply added",
      responseId: created.id,
    };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not add household reply. Try again."),
    };
  }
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

export async function updateGuestAttendancesAction(
  input: unknown,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = updateGuestAttendancesSchema.safeParse(input);
    if (!parsed.success) {
      return { error: "Check attendance and meal choices for each segment." };
    }

    const response = await withDbRetry(() =>
      prisma.guestResponse.findUnique({
        where: { id: parsed.data.responseId },
        select: {
          id: true,
          invite: {
            select: {
              eventId: true,
              event: {
                select: {
                  status: true,
                  ceremonies: { select: { id: true } },
                },
              },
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

    const ceremonyIds = new Set(
      response.invite.event.ceremonies.map((ceremony) => ceremony.id),
    );
    for (const attendance of parsed.data.attendances) {
      if (!ceremonyIds.has(attendance.ceremonyId)) {
        return { error: "One of the segments is not on this event." };
      }
      if (attendance.attending === "YES" && !attendance.mealPreference) {
        return {
          error: "Choose a meal preference for each segment marked Coming.",
        };
      }
    }

    await withDbRetry(() =>
      prisma.$transaction(async (tx) => {
        await tx.ceremonyAttendance.deleteMany({
          where: { guestResponseId: response.id },
        });
        await tx.ceremonyAttendance.createMany({
          data: parsed.data.attendances.map((attendance) => ({
            guestResponseId: response.id,
            ceremonyId: attendance.ceremonyId,
            attending: attendance.attending,
            mealPreference:
              attendance.attending === "YES"
                ? (attendance.mealPreference ?? null)
                : null,
            allergyNote:
              attendance.attending === "YES"
                ? attendance.allergyNote?.trim() || null
                : null,
          })),
        });
      }),
    );

    revalidatePath(`/events/${eventId}`);
    revalidatePath("/people");
    revalidatePath(`/people/${response.id}`);
    return { ok: true, message: "Attendance saved" };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not save attendance. Try again."),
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
