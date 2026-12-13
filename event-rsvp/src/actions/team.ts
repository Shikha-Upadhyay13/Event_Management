"use server";

import { revalidatePath } from "next/cache";
import { EventMemberRole } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { absoluteUrl } from "@/lib/absolute-url";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { transferHostError } from "@/lib/host-transfer";
import { requireEventAccess } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { sendSecurityAlertEmail } from "@/lib/security-email";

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

const transferSchema = z.object({
  eventId: z.string().cuid(),
  memberId: z.string().cuid(),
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
      return {
        error:
          "Cannot remove the primary host. Transfer ownership first.",
      };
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

export async function transferEventHostAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const userId = await requireUserId();
    const parsed = transferSchema.safeParse({
      eventId: formData.get("eventId"),
      memberId: formData.get("memberId"),
    });
    if (!parsed.success) {
      return { error: "Pick a teammate to become the primary host." };
    }

    await requireEventAccess(parsed.data.eventId, userId, EventMemberRole.OWNER);

    const event = await withDbRetry(() =>
      prisma.event.findUnique({
        where: { id: parsed.data.eventId },
        select: { id: true, hostId: true, title: true },
      }),
    );
    if (!event) {
      return { error: "Event not found." };
    }

    const target = await withDbRetry(() =>
      prisma.eventMember.findFirst({
        where: {
          id: parsed.data.memberId,
          eventId: parsed.data.eventId,
        },
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      }),
    );
    if (!target) {
      return { error: "Teammate not found on this event." };
    }

    const ruleError = transferHostError({
      actorId: userId,
      hostId: event.hostId,
      targetUserId: target.userId,
      targetRole: target.role,
    });
    if (ruleError) {
      return { error: ruleError };
    }

    const previousHostId = event.hostId;

    await withDbRetry(() =>
      prisma.$transaction([
        prisma.event.update({
          where: { id: event.id },
          data: { hostId: target.userId },
        }),
        prisma.eventMember.update({
          where: { id: target.id },
          data: { role: EventMemberRole.OWNER },
        }),
        prisma.eventMember.updateMany({
          where: {
            eventId: event.id,
            userId: event.hostId,
          },
          data: { role: EventMemberRole.EDITOR },
        }),
      ]),
    );

    const eventUrl = await absoluteUrl(`/events/${event.id}`);
    const incomingName = target.user.name || target.user.email;

    void sendSecurityAlertEmail({
      userId: previousHostId,
      subject: `Primary host transferred — ${event.title}`,
      text: [
        `You transferred primary host on “${event.title}” to ${incomingName}.`,
        "",
        "You remain on the team as an editor.",
        `Open the event: ${eventUrl}`,
        "",
        "If you did not do this, contact your co-hosts immediately.",
        "",
        "— GatherCount",
      ].join("\n"),
    });

    void sendSecurityAlertEmail({
      userId: target.userId,
      subject: `You are now primary host — ${event.title}`,
      text: [
        `You are now the primary host for “${event.title}”.`,
        "",
        "You can manage the roster, archive the event, and transfer ownership again from the Team tab.",
        `Open the event: ${eventUrl}`,
        "",
        "— GatherCount",
      ].join("\n"),
    });

    revalidatePath(`/events/${parsed.data.eventId}`);
    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return {
      ok: true,
      message: `${target.user.name || target.user.email} is now the primary host.`,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return { error: "Please sign in again." };
    }
    return {
      error: friendlyDbError(
        error,
        "Could not transfer primary host. Try again.",
      ),
    };
  }
}
