import { buildCateringSheet } from "@/lib/catering";
import { prisma } from "@/lib/prisma";

export async function getEventCatering(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      ceremonies: { orderBy: { sortOrder: "asc" } },
      invite: {
        include: {
          responses: {
            include: {
              attendances: true,
            },
          },
        },
      },
    },
  });

  if (!event) {
    return null;
  }

  const ceremonyLabel = new Map(
    event.ceremonies.map((c) => [c.id, c.label] as const),
  );

  const rows =
    event.invite?.responses.flatMap((response) =>
      response.attendances.map((attendance) => ({
        attending: attendance.attending,
        mealPreference: attendance.mealPreference,
        partySize: response.partySize,
        ceremonyId: attendance.ceremonyId,
        ceremonyLabel: ceremonyLabel.get(attendance.ceremonyId) ?? "Ceremony",
      })),
    ) ?? [];

  // Ensure every ceremony appears even with zero replies.
  for (const ceremony of event.ceremonies) {
    if (!rows.some((r) => r.ceremonyId === ceremony.id)) {
      rows.push({
        attending: "NO",
        mealPreference: null,
        partySize: 0,
        ceremonyId: ceremony.id,
        ceremonyLabel: ceremony.label,
      });
    }
  }

  const summaries = buildCateringSheet(rows, event.bufferPercent).sort(
    (a, b) => {
      const orderA =
        event.ceremonies.find((c) => c.id === a.ceremonyId)?.sortOrder ?? 0;
      const orderB =
        event.ceremonies.find((c) => c.id === b.ceremonyId)?.sortOrder ?? 0;
      return orderA - orderB;
    },
  );

  return {
    event,
    summaries,
    responseCount: event.invite?.responses.length ?? 0,
  };
}
