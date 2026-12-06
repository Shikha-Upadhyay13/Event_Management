import type { AttendanceStatus, MealPreference } from "@prisma/client";

export type AttendanceRow = {
  attending: AttendanceStatus;
  mealPreference: MealPreference | null;
  partySize: number;
  ceremonyId: string;
  ceremonyLabel: string;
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
    ].join(","),
  );

  return [header, ...lines].join("\n");
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
