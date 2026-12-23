import { getEventCatering } from "@/lib/catering-query";
import { withDbRetry } from "@/lib/db";
import { accessibleEventsWhere } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import {
  compactVendorForAssistant,
  describeMatchProfile,
} from "@/lib/vendor-match";
import { getVendorMatchesForEvent } from "@/lib/vendor-match-query";
import {
  BUDGET_BAND_LABELS,
  VENDOR_CATEGORY_LABELS,
} from "@/lib/vendors";

/** Compact host-scoped snapshot for grounded chat. Cap keeps prompts small. */
export async function buildHostContext(userId: string) {
  const events = await withDbRetry(() =>
    prisma.event.findMany({
      where: accessibleEventsWhere(userId),
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        eventType: true,
        coupleNames: true,
        city: true,
        startsOn: true,
        endsOn: true,
        status: true,
        bufferPercent: true,
      },
    }),
  );

  const eventBlocks = [];
  let matchSlots = 2;
  for (const event of events) {
    const catering = await getEventCatering(event.id);
    if (!catering) continue;

    const households =
      catering.event.invite?.responses.slice(0, 25).map((response) => ({
        id: response.id,
        name: response.respondentName,
        phone: response.phone,
        partySize: response.partySize,
        notes: response.notes,
        attendances: response.attendances.map((a) => {
          const ceremony = catering.event.ceremonies.find(
            (c) => c.id === a.ceremonyId,
          );
          return {
            ceremony: ceremony?.label ?? a.ceremonyId,
            attending: a.attending,
            meal: a.mealPreference,
            allergy: a.allergyNote,
          };
        }),
      })) ?? [];

    let vendorMatch = null;
    if (matchSlots > 0) {
      matchSlots -= 1;
      const match = await getVendorMatchesForEvent(event.id, userId, {
        limit: 5,
      });
      vendorMatch = match
        ? {
            summary: describeMatchProfile(match.profile),
            suggestedBudget: BUDGET_BAND_LABELS[match.profile.suggestedBudget],
            shortlist: match.matches.map(compactVendorForAssistant),
          }
        : null;
    }

    eventBlocks.push({
      id: event.id,
      title: event.title,
      eventType: event.eventType,
      coupleNames: event.coupleNames,
      city: event.city,
      startsOn: event.startsOn,
      endsOn: event.endsOn,
      status: event.status,
      bufferPercent: event.bufferPercent,
      replyCount: catering.responseCount,
      ceremonies: catering.event.ceremonies.map((c) => ({
        label: c.label,
        venue: c.venue,
        startsAt: c.startsAt,
      })),
      catering: catering.summaries.map((s) => ({
        ceremony: s.label,
        confirmed: s.confirmedGuests,
        maybe: s.maybeGuests,
        veg: s.meals.VEG,
        nonVeg: s.meals.NON_VEG,
        jain: s.meals.JAIN,
        child: s.meals.CHILD,
        other: s.meals.OTHER,
        unspecified: s.meals.UNSPECIFIED,
        guarantee: s.recommendedGuarantee,
        capacity: s.capacity ?? null,
      })),
      vendorMatch,
      households,
    });
  }

  const vendors = await withDbRetry(() =>
    prisma.vendor.findMany({
      where: { isActive: true },
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
      take: 24,
      select: {
        name: true,
        slug: true,
        category: true,
        city: true,
        area: true,
        budgetBand: true,
        startingPriceInr: true,
        shortBio: true,
        phone: true,
        isFeatured: true,
      },
    }),
  );

  return {
    generatedAt: new Date().toISOString(),
    hostUserId: userId,
    events: eventBlocks,
    curatedVendors: vendors.map((vendor) => ({
      name: vendor.name,
      slug: vendor.slug,
      category: VENDOR_CATEGORY_LABELS[vendor.category],
      city: vendor.city,
      area: vendor.area,
      budget: BUDGET_BAND_LABELS[vendor.budgetBand],
      startingPriceInr: vendor.startingPriceInr,
      shortBio: vendor.shortBio,
      phone: vendor.phone,
      featured: vendor.isFeatured,
      path: `/vendors/${vendor.slug}`,
    })),
  };
}

export function assistantConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

/** @deprecated use assistantConfigured */
export function assistantGatewayConfigured() {
  return assistantConfigured();
}

export const ASSISTANT_SYSTEM_PROMPT = `You are GatherCount Assistant — a helpful ChatGPT-style planning companion for hosts of weddings, birthdays, and corporate events.
Answer ONLY using the JSON context provided below (their events with eventType, ceremonies/segments, RSVP households, catering counts, curatedVendors, and per-event vendorMatch shortlists).
If the answer is not in the context, say you do not have that in GatherCount yet.
Never invent people, phone numbers, plate counts, venues, or vendors. When recommending vendors, use only curatedVendors / vendorMatch entries and cite why (city, budget, score, reasons).

Style:
- Be conversational, clear, and useful — like ChatGPT.
- Match wording to the event type (ceremony vs segment, wedding vs birthday vs corporate).
- Use Markdown: short headings, bullet lists, and bold for key numbers.
- When listing catering, include segment/ceremony name and numbers in a clean list or table-like bullets.
- When listing vendors, include category, city, budget band, and the GatherCount path (/vendors/...).
- Offer a WhatsApp-ready paste block when asked to summarize for sharing.
- End with one short follow-up question when it helps the host decide next.`;
