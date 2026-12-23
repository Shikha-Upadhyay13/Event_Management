import {
  buildCateringSheet,
  collectAllergyNotes,
  type AllergyNoteEntry,
  type AttendanceRow,
  type CeremonyCateringSummary,
} from "@/lib/catering";
import { prisma } from "@/lib/prisma";

export async function getEventCatering(eventId: string): Promise<{
  event: NonNullable<Awaited<ReturnType<typeof loadEvent>>>;
  summaries: CeremonyCateringSummary[];
  allergies: AllergyNoteEntry[];
  responseCount: number;
} | null> {
  const event = await loadEvent(eventId);
  if (!event) {
    return null;
  }

  const ceremonyLabel = new Map(
    event.ceremonies.map((c) => [c.id, c.label] as const),
  );

  const rows: AttendanceRow[] =
    event.invite?.responses.flatMap((response) =>
      response.attendances.map((attendance) => ({
        attending: attendance.attending,
        mealPreference: attendance.mealPreference,
        partySize: response.partySize,
        ceremonyId: attendance.ceremonyId,
        ceremonyLabel: ceremonyLabel.get(attendance.ceremonyId) ?? "Ceremony",
        respondentName: response.respondentName,
        allergyNote: attendance.allergyNote,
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
        respondentName: null,
        allergyNote: null,
      });
    }
  }

  const summaries = buildCateringSheet(rows, event.bufferPercent)
    .map((summary) => ({
      ...summary,
      capacity:
        event.ceremonies.find((c) => c.id === summary.ceremonyId)?.capacity ??
        null,
    }))
    .sort((a, b) => {
      const orderA =
        event.ceremonies.find((c) => c.id === a.ceremonyId)?.sortOrder ?? 0;
      const orderB =
        event.ceremonies.find((c) => c.id === b.ceremonyId)?.sortOrder ?? 0;
      return orderA - orderB;
    });

  const ceremonyOrder = new Map(
    event.ceremonies.map((ceremony, index) => [ceremony.id, index] as const),
  );
  const allergies = collectAllergyNotes(rows).sort((a, b) => {
    const order =
      (ceremonyOrder.get(a.ceremonyId) ?? 0) -
      (ceremonyOrder.get(b.ceremonyId) ?? 0);
    if (order !== 0) return order;
    return a.respondentName.localeCompare(b.respondentName);
  });

  return {
    event,
    summaries,
    allergies,
    responseCount: event.invite?.responses.length ?? 0,
  };
}

function loadEvent(eventId: string) {
  return prisma.event.findUnique({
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
}
