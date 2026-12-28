"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { validatePartySize } from "@/lib/party-size";
import { findPhoneMatch } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { isReplyDeadlinePassed } from "@/lib/reply-deadline";
import { rsvpSchema } from "@/lib/validations";

export type LookupRsvpResult =
  | {
      found: true;
      respondentName: string;
      phone: string;
      partySize: number;
      notes: string;
      attendances: Array<{
        ceremonyId: string;
        attending: "YES" | "NO" | "MAYBE";
        mealPreference: "VEG" | "NON_VEG" | "JAIN" | "CHILD" | "OTHER" | null;
        allergyNote: string;
      }>;
    }
  | { found: false }
  | { error: string };

export async function lookupRsvpAction(
  token: string,
  phone: string,
): Promise<LookupRsvpResult> {
  try {
    const cleaned = phone.trim();
    if (!cleaned) return { found: false };

    const invite = await withDbRetry(() =>
      prisma.invite.findUnique({
        where: { publicToken: token },
        select: { id: true, isActive: true, replyBy: true },
      }),
    );

    if (!invite || !invite.isActive) {
      return { error: "This invite link is no longer active." };
    }
    if (isReplyDeadlinePassed(invite.replyBy)) {
      return { error: "The reply deadline for this invite has passed." };
    }

    const candidates = await withDbRetry(() =>
      prisma.guestResponse.findMany({
        where: { inviteId: invite.id, phone: { not: null } },
        select: { id: true, phone: true },
        orderBy: { updatedAt: "desc" },
      }),
    );
    const match = findPhoneMatch(candidates, cleaned);
    if (!match) return { found: false };

    const existing = await withDbRetry(() =>
      prisma.guestResponse.findUnique({
        where: { id: match.id },
        include: { attendances: true },
      }),
    );

    if (!existing) return { found: false };

    return {
      found: true,
      respondentName: existing.respondentName,
      phone: existing.phone ?? cleaned,
      partySize: existing.partySize,
      notes: existing.notes ?? "",
      attendances: existing.attendances.map((a) => ({
        ceremonyId: a.ceremonyId,
        attending: a.attending,
        mealPreference: a.mealPreference,
        allergyNote: a.allergyNote ?? "",
      })),
    };
  } catch (error) {
    return {
      error: friendlyDbError(
        error,
        "Could not look up your reply. Try again.",
      ),
    };
  }
}

export async function submitRsvpAction(input: unknown) {
  try {
    const parsed = rsvpSchema.safeParse(input);
    if (!parsed.success) {
      return { error: "Please check your answers and try again." };
    }

    const data = parsed.data;
    const headerStore = await headers();
    const ip =
      headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headerStore.get("x-real-ip") ||
      "unknown";

    const limited = rateLimit(`rsvp:${data.token}:${ip}`, 8, 60_000);
    if (!limited.ok) {
      return {
        error: "Too many submissions. Please wait a minute and try again.",
      };
    }

    const invite = await withDbRetry(() =>
      prisma.invite.findUnique({
        where: { publicToken: data.token },
        include: {
          event: { include: { ceremonies: true } },
        },
      }),
    );

    if (!invite || !invite.isActive) {
      return { error: "This invite link is no longer active." };
    }
    if (isReplyDeadlinePassed(invite.replyBy)) {
      return { error: "The reply deadline for this invite has passed." };
    }

    const partySizeError = validatePartySize(
      data.partySize,
      invite.maxPartySize,
    );
    if (partySizeError) {
      return { error: partySizeError };
    }

    const ceremonyIds = new Set(invite.event.ceremonies.map((c) => c.id));
    for (const attendance of data.attendances) {
      if (!ceremonyIds.has(attendance.ceremonyId)) {
        return { error: "One of the ceremonies is invalid for this invite." };
      }
      if (attendance.attending === "YES" && !attendance.mealPreference) {
        return {
          error:
            "Choose a meal preference for each ceremony you will attend.",
        };
      }
    }

    const phone = data.phone?.trim() || null;

    const response = await withDbRetry(() =>
      prisma.$transaction(async (tx) => {
        if (phone) {
          const candidates = await tx.guestResponse.findMany({
            where: { inviteId: invite.id, phone: { not: null } },
            select: { id: true, phone: true },
            orderBy: { updatedAt: "desc" },
          });
          const existing = findPhoneMatch(candidates, phone);
          if (existing) {
            await tx.ceremonyAttendance.deleteMany({
              where: { guestResponseId: existing.id },
            });
            return tx.guestResponse.update({
              where: { id: existing.id },
              data: {
                respondentName: data.respondentName,
                partySize: data.partySize,
                notes: data.notes || null,
                attendances: {
                  create: data.attendances.map((a) => ({
                    ceremonyId: a.ceremonyId,
                    attending: a.attending,
                    mealPreference:
                      a.attending === "YES" ? a.mealPreference ?? null : null,
                    allergyNote: a.allergyNote || null,
                  })),
                },
              },
            });
          }
        }

        return tx.guestResponse.create({
          data: {
            inviteId: invite.id,
            respondentName: data.respondentName,
            phone,
            partySize: data.partySize,
            notes: data.notes || null,
            attendances: {
              create: data.attendances.map((a) => ({
                ceremonyId: a.ceremonyId,
                attending: a.attending,
                mealPreference:
                  a.attending === "YES" ? a.mealPreference ?? null : null,
                allergyNote: a.allergyNote || null,
              })),
            },
          },
        });
      }),
    );

    revalidatePath(`/events/${invite.eventId}`);
    revalidatePath("/people");
    return { ok: true as const, responseId: response.id };
  } catch (error) {
    return {
      error: friendlyDbError(
        error,
        "Could not submit your reply. Please try again.",
      ),
    };
  }
}
