import type { AttendanceStatus, MealPreference } from "@prisma/client";
import { capacityStatus } from "@/lib/capacity";

export type AttendanceRow = {
  attending: AttendanceStatus;
  mealPreference: MealPreference | null;
  partySize: number;
  ceremonyId: string;
  ceremonyLabel: string;
  respondentName?: string | null;
  allergyNote?: string | null;
};

export type MealBreakdown = Record<MealPreference | "UNSPECIFIED", number>;

export type CeremonyCateringSummary = {
  ceremonyId: string;
  label: string;
  confirmedGuests: number;
  maybeGuests: number;
  declinedGuests: number;
  meals: MealBreakdown;
  recommendedGuarantee: number;
  bufferPercent: number;
  /** Venue seat capacity for this segment, if the host set one. */
  capacity?: number | null;
};

export type AllergyNoteEntry = {
  ceremonyId: string;
  ceremonyLabel: string;
  respondentName: string;
  partySize: number;
  attending: AttendanceStatus;
  note: string;
};

function emptyMeals(): MealBreakdown {
  return {
    VEG: 0,
    NON_VEG: 0,
    JAIN: 0,
    CHILD: 0,
    OTHER: 0,
    UNSPECIFIED: 0,
  };
}

export function buildCateringSheet(
  rows: AttendanceRow[],
  bufferPercent = 7,
): CeremonyCateringSummary[] {
  const byCeremony = new Map<
    string,
    {
      label: string;
      confirmed: number;
      maybe: number;
      declined: number;
      meals: MealBreakdown;
    }
  >();

  for (const row of rows) {
    const current = byCeremony.get(row.ceremonyId) ?? {
      label: row.ceremonyLabel,
      confirmed: 0,
      maybe: 0,
      declined: 0,
      meals: emptyMeals(),
    };

    if (row.attending === "YES") {
      current.confirmed += row.partySize;
      const key = row.mealPreference ?? "UNSPECIFIED";
      current.meals[key] += row.partySize;
    } else if (row.attending === "MAYBE") {
      current.maybe += row.partySize;
    } else {
      current.declined += row.partySize;
    }

    byCeremony.set(row.ceremonyId, current);
  }

  return Array.from(byCeremony.entries()).map(([ceremonyId, data]) => {
    const recommendedGuarantee = Math.ceil(
      data.confirmed * (1 + bufferPercent / 100),
    );
    return {
      ceremonyId,
      label: data.label,
      confirmedGuests: data.confirmed,
      maybeGuests: data.maybe,
      declinedGuests: data.declined,
      meals: data.meals,
      recommendedGuarantee,
      bufferPercent,
    };
  });
}

/** Allergy notes for guests who may still eat (confirmed or maybe). */
export function collectAllergyNotes(rows: AttendanceRow[]): AllergyNoteEntry[] {
  const entries: AllergyNoteEntry[] = [];

  for (const row of rows) {
    const note = row.allergyNote?.trim();
    if (!note || row.partySize <= 0) continue;
    if (row.attending !== "YES" && row.attending !== "MAYBE") continue;

    entries.push({
      ceremonyId: row.ceremonyId,
      ceremonyLabel: row.ceremonyLabel,
      respondentName: row.respondentName?.trim() || "Guest",
      partySize: row.partySize,
      attending: row.attending,
      note,
    });
  }

  return entries.sort((a, b) => {
    const ceremony = a.ceremonyLabel.localeCompare(b.ceremonyLabel);
    if (ceremony !== 0) return ceremony;
    return a.respondentName.localeCompare(b.respondentName);
  });
}

export function cateringToCsv(summaries: CeremonyCateringSummary[]): string {
  const header = [
    "Ceremony",
    "Confirmed",
    "Maybe",
    "Declined",
    "Veg",
    "Non-veg",
    "Jain",
    "Child",
    "Other",
    "Unspecified",
    "Buffer %",
    "Recommended guarantee",
    "Capacity",
  ].join(",");

  const lines = summaries.map((s) =>
    [
      csvEscape(s.label),
      s.confirmedGuests,
      s.maybeGuests,
      s.declinedGuests,
      s.meals.VEG,
      s.meals.NON_VEG,
      s.meals.JAIN,
      s.meals.CHILD,
      s.meals.OTHER,
      s.meals.UNSPECIFIED,
      s.bufferPercent,
      s.recommendedGuarantee,
      s.capacity ?? "",
    ].join(","),
  );

  return [header, ...lines].join("\n");
}

export function allergiesToCsv(entries: AllergyNoteEntry[]): string {
  const header = [
    "Ceremony",
    "Guest",
    "Party size",
    "Attending",
    "Allergy note",
  ].join(",");

  const lines = entries.map((entry) =>
    [
      csvEscape(entry.ceremonyLabel),
      csvEscape(entry.respondentName),
      entry.partySize,
      entry.attending,
      csvEscape(entry.note),
    ].join(","),
  );

  return [header, ...lines].join("\n");
}

/** Plate counts CSV, with an allergy section when notes exist. */
export function cateringExportCsv(
  summaries: CeremonyCateringSummary[],
  allergies: AllergyNoteEntry[] = [],
): string {
  const sheet = cateringToCsv(summaries);
  if (allergies.length === 0) return sheet;
  return `${sheet}\n\n${allergiesToCsv(allergies)}`;
}

export function buildCateringShareText(input: {
  eventTitle: string;
  summaries: CeremonyCateringSummary[];
  allergies?: AllergyNoteEntry[];
}): string {
  const lines = [`Catering sheet — ${input.eventTitle}`, ""];

  for (const summary of input.summaries) {
    const seats = capacityStatus(
      summary.capacity,
      summary.confirmedGuests,
      summary.maybeGuests,
    );
    const cap = seats.capacity ? ` · cap ${seats.capacity}` : "";
    lines.push(
      `${summary.label}: ${summary.confirmedGuests} confirmed · guarantee ${summary.recommendedGuarantee} (buffer ${summary.bufferPercent}%)${cap}`,
    );
    lines.push(
      `  Veg ${summary.meals.VEG} · Non-veg ${summary.meals.NON_VEG} · Jain ${summary.meals.JAIN} · Child ${summary.meals.CHILD} · Other ${summary.meals.OTHER} · Unspecified ${summary.meals.UNSPECIFIED} · Maybe ${summary.maybeGuests}`,
    );
    if (seats.warning) {
      lines.push(`  Capacity: ${seats.warning}`);
    }
  }

  const allergies = input.allergies ?? [];
  if (allergies.length > 0) {
    lines.push("", "Allergies / dietary notes");
    for (const entry of allergies) {
      const maybe = entry.attending === "MAYBE" ? " (maybe)" : "";
      lines.push(
        `- ${entry.ceremonyLabel} · ${entry.respondentName} (${entry.partySize})${maybe}: ${entry.note}`,
      );
    }
  }

  return lines.join("\n").trim();
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
