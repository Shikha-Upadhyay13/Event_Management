import { getEventCatering } from "@/lib/catering-query";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

/** Compact host-scoped snapshot for grounded chat. Cap keeps prompts small. */
export async function buildHostContext(userId: string) {
  const events = await withDbRetry(() =>
    prisma.event.findMany({
      where: { hostId: userId },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        coupleNames: true,
        city: true,
        startsOn: true,
        status: true,
        bufferPercent: true,
      },
    }),
  );

  const eventBlocks = [];
  for (const event of events) {
    const catering = await getEventCatering(event.id);
    if (!catering) continue;

    const households =
      catering.event.invite?.responses.slice(0, 40).map((response) => ({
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

    eventBlocks.push({
      id: event.id,
      title: event.title,
      coupleNames: event.coupleNames,
      city: event.city,
      startsOn: event.startsOn,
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
        guarantee: s.recommendedGuarantee,
      })),
      households,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    hostUserId: userId,
    events: eventBlocks,
  };
}

export function assistantConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

/** @deprecated use assistantConfigured */
export function assistantGatewayConfigured() {
  return assistantConfigured();
}

export const ASSISTANT_SYSTEM_PROMPT = `You are GatherCount Assistant — a helpful ChatGPT-style wedding planning companion for the host.
Answer ONLY using the JSON context provided below (their events, ceremonies, RSVP households, and catering counts).
If the answer is not in the context, say you do not have that in GatherCount yet.
Never invent people, phone numbers, plate counts, venues, or vendors.

Style:
- Be conversational, clear, and useful — like ChatGPT.
- Use Markdown: short headings, bullet lists, and bold for key numbers.
- When listing catering, include ceremony name and numbers in a clean list or table-like bullets.
- Offer a WhatsApp-ready paste block when asked to summarize for sharing.
- End with one short follow-up question when it helps the host decide next.`;
