"use server";

import { EventMemberRole } from "@prisma/client";
import { Resend } from "resend";
import { auth } from "@/auth";
import { getAccountHostPreferences } from "@/actions/preferences";
import { buildReplyDigest } from "@/lib/digest";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { requireEventAccess } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppCloudText, whatsappCloudConfigured } from "@/lib/whatsapp";

async function loadDigestPayload(eventId: string, userId: string) {
  await requireEventAccess(eventId, userId, EventMemberRole.VIEWER);

  const event = await withDbRetry(() =>
    prisma.event.findFirst({
      where: {
        id: eventId,
        OR: [{ hostId: userId }, { members: { some: { userId } } }],
      },
      include: {
        ceremonies: { orderBy: { sortOrder: "asc" } },
        invite: {
          include: {
            responses: {
              orderBy: { updatedAt: "desc" },
              include: {
                attendances: true,
              },
            },
          },
        },
      },
    }),
  );

  if (!event) {
    throw new Error("Event not found");
  }

  const ceremonyLabel = new Map(
    event.ceremonies.map((c) => [c.id, c.label] as const),
  );

  const text = buildReplyDigest({
    eventTitle: event.title,
    coupleNames: event.coupleNames,
    responses:
      event.invite?.responses.map((response) => ({
        respondentName: response.respondentName,
        partySize: response.partySize,
        phone: response.phone,
        notes: response.notes,
        attendances: response.attendances.map((a) => ({
          ceremonyLabel: ceremonyLabel.get(a.ceremonyId) ?? "Ceremony",
          attending: a.attending,
          mealPreference: a.mealPreference,
        })),
      })) ?? [],
  });

  return { event, text };
}

export async function getReplyDigestAction(eventId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }
    const { text } = await loadDigestPayload(eventId, session.user.id);
    return { ok: true as const, text };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not build the summary. Try again."),
    };
  }
}

export async function sendHostDigestAction(eventId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
      return { error: "Please sign in again." };
    }

    if (!process.env.AUTH_RESEND_KEY) {
      return {
        error: "Add AUTH_RESEND_KEY to email digests from this workspace.",
      };
    }

    const prefs = await getAccountHostPreferences(session.user.id);
    if (prefs && !prefs.emailDigestReplies) {
      return {
        error:
          "Reply digest emails are turned off in Settings → Notifications.",
      };
    }

    const { event, text } = await loadDigestPayload(eventId, session.user.id);
    const resend = new Resend(process.env.AUTH_RESEND_KEY);
    const from =
      process.env.EMAIL_FROM ?? "GatherCount <onboarding@resend.dev>";

    await resend.emails.send({
      from,
      to: session.user.email,
      subject: `Reply summary — ${event.title}`,
      text,
    });

    return { ok: true as const };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not email the digest. Try again."),
    };
  }
}

export async function sendWhatsAppDigestAction(
  eventId: string,
  phone: string,
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    if (!whatsappCloudConfigured()) {
      return {
        error:
          "WhatsApp Cloud API is not configured. Copy the summary or add WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID.",
      };
    }

    await requireEventAccess(eventId, session.user.id, EventMemberRole.EDITOR);
    const { text } = await loadDigestPayload(eventId, session.user.id);
    const result = await sendWhatsAppCloudText({
      toPhone: phone,
      body: text,
    });

    if (!result.ok) {
      return { error: result.error };
    }

    return { ok: true as const };
  } catch (error) {
    return {
      error: friendlyDbError(
        error,
        "Could not send WhatsApp digest. Try again.",
      ),
    };
  }
}
