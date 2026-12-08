import type { BudgetBand, VendorCategory } from "@prisma/client";
import { getEventCatering } from "@/lib/catering-query";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import {
  buildEventMatchProfile,
  matchVendorsForEvent,
  type EventMatchProfile,
  type VendorMatchResult,
} from "@/lib/vendor-match";

export async function getVendorMatchesForEvent(
  eventId: string,
  userId: string,
  options?: {
    preferredBudget?: BudgetBand;
    category?: VendorCategory;
    requireCity?: boolean;
    limit?: number;
  },
): Promise<{
  profile: EventMatchProfile;
  matches: VendorMatchResult[];
} | null> {
  const event = await withDbRetry(() =>
    prisma.event.findFirst({
      where: {
        id: eventId,
        OR: [{ hostId: userId }, { members: { some: { userId } } }],
      },
      select: {
        id: true,
        title: true,
        city: true,
        startsOn: true,
      },
    }),
  );

  if (!event) return null;

  const catering = await getEventCatering(event.id);
  if (!catering) return null;

  const profile = buildEventMatchProfile({
    eventId: event.id,
    title: event.title,
    city: event.city,
    startsOn: event.startsOn,
    replyCount: catering.responseCount,
    summaries: catering.summaries,
  });

  const vendors = await withDbRetry(() =>
    prisma.vendor.findMany({
      where: { isActive: true },
    }),
  );

  const matches = matchVendorsForEvent(vendors, profile, options);
  return { profile, matches };
}
