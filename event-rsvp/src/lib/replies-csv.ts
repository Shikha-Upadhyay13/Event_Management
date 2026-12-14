export type RepliesCsvAttendance = {
  ceremonyLabel: string;
  attending: string;
  mealPreference: string | null;
  allergyNote: string | null;
};

export type RepliesCsvHousehold = {
  respondentName: string;
  phone: string | null;
  partySize: number;
  notes: string | null;
  updatedAt: Date | string;
  attendances: RepliesCsvAttendance[];
};

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatUpdatedAt(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

/** One CSV row per household × ceremony attendance (or one row if none). */
export function repliesToCsv(households: RepliesCsvHousehold[]): string {
  const header = [
    "Name",
    "Phone",
    "Party size",
    "Notes",
    "Updated at",
    "Ceremony",
    "Attending",
    "Meal",
    "Allergy note",
  ].join(",");

  const lines: string[] = [];
  for (const household of households) {
    const base = [
      csvEscape(household.respondentName),
      csvEscape(household.phone?.trim() || ""),
      household.partySize,
      csvEscape(household.notes?.trim() || ""),
      csvEscape(formatUpdatedAt(household.updatedAt)),
    ];

    if (household.attendances.length === 0) {
      lines.push([...base, "", "", "", ""].join(","));
      continue;
    }

    for (const attendance of household.attendances) {
      lines.push(
        [
          ...base,
          csvEscape(attendance.ceremonyLabel),
          csvEscape(attendance.attending),
          csvEscape(attendance.mealPreference || ""),
          csvEscape(attendance.allergyNote?.trim() || ""),
        ].join(","),
      );
    }
  }

  return [header, ...lines].join("\n");
}
