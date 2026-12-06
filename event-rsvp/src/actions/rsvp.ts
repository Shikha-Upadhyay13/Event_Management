"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { rsvpSchema } from "@/lib/validations";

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
          const existing = await tx.guestResponse.findFirst({
            where: { inviteId: invite.id, phone },
          });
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
