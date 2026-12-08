"use server";

import { revalidatePath } from "next/cache";
import { EventMemberRole } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { requireEventAccess } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";

const inviteSchema = z.object({
  eventId: z.string().cuid(),
  email: z.string().trim().email().max(120),
  role: z.enum(["EDITOR", "VIEWER"]),
});

const memberSchema = z.object({
  eventId: z.string().cuid(),
  memberId: z.string().cuid(),
});

const roleSchema = memberSchema.extend({
  role: z.enum(["EDITOR", "VIEWER", "OWNER"]),
});

type ActionState = { error?: string; ok?: boolean; message?: string } | null;

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function inviteEventMemberAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = inviteSchema.safeParse({
      eventId: formData.get("eventId"),
      email: formData.get("email"),
      role: formData.get("role") || "EDITOR",
    });
    if (!parsed.success) {
      return { error: "Enter a valid email and role." };
    }

    await requireEventAccess(parsed.data.eventId, userId, EventMemberRole.OWNER);

    const email = parsed.data.email.toLowerCase();
    const invitee = await withDbRetry(() =>
      prisma.user.findUnique({ where: { email } }),
    );

    if (!invitee) {
      return {
        error:
          "That email does not have a GatherCount account yet. Ask them to sign in once, then invite again.",
      };
    }

    if (invitee.id === userId) {
      return { error: "You are already on this event." };
    }

    await withDbRetry(() =>
      prisma.eventMember.upsert({
        where: {
          eventId_userId: {
            eventId: parsed.data.eventId,
            userId: invitee.id,
          },
        },
        update: {
          role: parsed.data.role,
          invitedBy: userId,
        },
        create: {
          eventId: parsed.data.eventId,
          userId: invitee.id,
          role: parsed.data.role,
          invitedBy: userId,
        },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    revalidatePath("/dashboard");
    return {
      ok: true,
      message: `Added ${email} as ${parsed.data.role.toLowerCase()}.`,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return { error: "Please sign in again." };
    }
    return {
      error: friendlyDbError(error, "Could not invite teammate. Try again."),
    };
  }
}

export async function updateEventMemberRoleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = roleSchema.safeParse({
      eventId: formData.get("eventId"),
      memberId: formData.get("memberId"),
      role: formData.get("role"),
    });
    if (!parsed.success) {
      return { error: "Invalid member update." };
    }

    await requireEventAccess(parsed.data.eventId, userId, EventMemberRole.OWNER);

    const member = await withDbRetry(() =>
      prisma.eventMember.findFirst({
        where: { id: parsed.data.memberId, eventId: parsed.data.eventId },
      }),
    );
    if (!member) {
      return { error: "Member not found." };
    }
    if (member.userId === userId && parsed.data.role !== "OWNER") {
      return { error: "You cannot demote your own owner role." };
    }

    await withDbRetry(() =>
      prisma.eventMember.update({
        where: { id: member.id },
        data: { role: parsed.data.role },
      }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    return { ok: true, message: "Role updated." };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not update role. Try again."),
    };
  }
}

export async function removeEventMemberAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = memberSchema.safeParse({
      eventId: formData.get("eventId"),
      memberId: formData.get("memberId"),
    });
    if (!parsed.success) {
      return { error: "Invalid member." };
    }

    await requireEventAccess(parsed.data.eventId, userId, EventMemberRole.OWNER);

    const member = await withDbRetry(() =>
      prisma.eventMember.findFirst({
        where: { id: parsed.data.memberId, eventId: parsed.data.eventId },
        include: { user: { select: { id: true, email: true } } },
      }),
    );
    if (!member) {
      return { error: "Member not found." };
    }
    if (member.role === "OWNER" && member.userId === userId) {
      return { error: "Owners cannot remove themselves." };
    }

    const event = await withDbRetry(() =>
      prisma.event.findUnique({
        where: { id: parsed.data.eventId },
        select: { hostId: true },
      }),
    );
    if (event?.hostId === member.userId) {
      return { error: "Cannot remove the original event host." };
    }

    await withDbRetry(() =>
      prisma.eventMember.delete({ where: { id: member.id } }),
    );

    revalidatePath(`/events/${parsed.data.eventId}`);
    revalidatePath("/dashboard");
    return { ok: true, message: `Removed ${member.user.email}.` };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not remove member. Try again."),
    };
  }
}
