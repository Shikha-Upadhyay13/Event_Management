"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { assertEventEditor } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import {
  addEventVendorSchema,
  eventVendorIdSchema,
  updateEventVendorSchema,
} from "@/lib/validations";

type ActionState = { error?: string; ok?: boolean; message?: string } | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

function emptyToNull(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function addEventVendorAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = addEventVendorSchema.safeParse({
      eventId: formData.get("eventId"),
      vendorId: formData.get("vendorId"),
      ceremonyId: formData.get("ceremonyId") ?? "",
      hostNote: formData.get("hostNote") ?? "",
    });
    if (!parsed.success) {
      return { error: "Pick an event and vendor to pin." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const vendor = await withDbRetry(() =>
      prisma.vendor.findFirst({
        where: { id: parsed.data.vendorId, isActive: true },
        select: { id: true },
      }),
    );
    if (!vendor) {
      return { error: "Vendor not found." };
    }

    const ceremonyId = emptyToNull(parsed.data.ceremonyId);
    if (ceremonyId) {
      const ceremony = await withDbRetry(() =>
        prisma.ceremony.findFirst({
          where: { id: ceremonyId, eventId: parsed.data.eventId },
          select: { id: true },
        }),
      );
      if (!ceremony) {
        return { error: "That segment is not on this event." };
      }
    }

    const existingCount = await withDbRetry(() =>
      prisma.eventVendor.count({ where: { eventId: parsed.data.eventId } }),
    );

    await withDbRetry(() =>
      prisma.eventVendor.upsert({
        where: {
          eventId_vendorId: {
            eventId: parsed.data.eventId,
            vendorId: parsed.data.vendorId,
          },
        },
        create: {
          eventId: parsed.data.eventId,
          vendorId: parsed.data.vendorId,
          ceremonyId,
          hostNote: emptyToNull(parsed.data.hostNote),
          sortOrder: existingCount,
        },
        update: {
          ceremonyId,
          hostNote: emptyToNull(parsed.data.hostNote),
        },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    revalidatePath("/vendors");
    revalidatePath("/vendors/match");
    return { ok: true, message: "Vendor pinned to this event." };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not pin vendor. Try again."),
    };
  }
}

export async function updateEventVendorAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = updateEventVendorSchema.safeParse({
      eventId: formData.get("eventId"),
      eventVendorId: formData.get("eventVendorId"),
      ceremonyId: formData.get("ceremonyId") ?? "",
      hostNote: formData.get("hostNote") ?? "",
    });
    if (!parsed.success) {
      return { error: "Could not update that vendor pin." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const pin = await withDbRetry(() =>
      prisma.eventVendor.findFirst({
        where: {
          id: parsed.data.eventVendorId,
          eventId: parsed.data.eventId,
        },
      }),
    );
    if (!pin) {
      return { error: "Vendor pin not found." };
    }

    const ceremonyId = emptyToNull(parsed.data.ceremonyId);
    if (ceremonyId) {
      const ceremony = await withDbRetry(() =>
        prisma.ceremony.findFirst({
          where: { id: ceremonyId, eventId: parsed.data.eventId },
          select: { id: true },
        }),
      );
      if (!ceremony) {
        return { error: "That segment is not on this event." };
      }
    }

    await withDbRetry(() =>
      prisma.eventVendor.update({
        where: { id: pin.id },
        data: {
          ceremonyId,
          ...(formData.has("hostNote")
            ? { hostNote: emptyToNull(parsed.data.hostNote) }
            : {}),
        },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true, message: "Vendor assignment updated." };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not update vendor pin. Try again."),
    };
  }
}

export async function removeEventVendorAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = eventVendorIdSchema.safeParse({
      eventId: formData.get("eventId"),
      eventVendorId: formData.get("eventVendorId"),
    });
    if (!parsed.success) {
      return { error: "Could not remove that vendor." };
    }

    await assertEventEditor(parsed.data.eventId, userId);

    const result = await withDbRetry(() =>
      prisma.eventVendor.deleteMany({
        where: {
          id: parsed.data.eventVendorId,
          eventId: parsed.data.eventId,
        },
      }),
    );
    if (result.count === 0) {
      return { error: "Vendor pin not found." };
    }

    revalidatePath(`/events/${parsed.data.eventId}`);
    revalidatePath("/vendors");
    revalidatePath("/vendors/match");
    return { ok: true, message: "Vendor removed from roster." };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not remove vendor. Try again."),
    };
  }
}
