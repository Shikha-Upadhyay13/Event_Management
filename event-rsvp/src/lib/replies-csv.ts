import { normalizePhoneDigits } from "@/lib/phone";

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

const MEAL_VALUES = ["VEG", "NON_VEG", "JAIN", "CHILD", "OTHER"] as const;

export type ParsedRepliesAttendance = {
  ceremonyLabel: string;
  attending: "YES" | "NO" | "MAYBE";
  mealPreference: (typeof MEAL_VALUES)[number] | null;
  allergyNote: string | null;
};

export type ParsedRepliesHousehold = {
  respondentName: string;
  phone: string | null;
  partySize: number;
  notes: string | null;
  attendances: ParsedRepliesAttendance[];
};

export type ParseRepliesCsvResult =
  | { ok: true; households: ParsedRepliesHousehold[]; rowCount: number }
  | { ok: false; error: string };

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i]!;
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

function splitCsvRows(csv: string): string[][] {
  const normalized = csv.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: string[][] = [];
  let buffer = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i]!;
    if (char === '"') {
      inQuotes = !inQuotes;
      buffer += char;
      continue;
    }
    if (char === "\n" && !inQuotes) {
      if (buffer.trim().length > 0) {
        rows.push(parseCsvLine(buffer));
      }
      buffer = "";
      continue;
    }
    buffer += char;
  }
  if (buffer.trim().length > 0) {
    rows.push(parseCsvLine(buffer));
  }
  return rows;
}

function householdKey(input: {
  respondentName: string;
  phone: string | null;
  partySize: number;
  notes: string | null;
}) {
  const phone = input.phone?.trim() || "";
  if (phone) return `phone:${normalizePhoneDigits(phone) || phone}`;
  return `name:${input.respondentName.trim().toLowerCase()}|${input.partySize}|${(input.notes ?? "").trim()}`;
}

function parseAttending(value: string): ParsedRepliesAttendance["attending"] | null {
  const next = value.trim().toUpperCase().replace(/\s+/g, "_");
  if (next === "COMING" || next === "YES") return "YES";
  if (next === "MAYBE") return "MAYBE";
  if (next === "NO" || next === "CANT_MAKE_IT" || next === "CAN’T_MAKE_IT") return "NO";
  return null;
}

function parseMeal(
  value: string,
): ParsedRepliesAttendance["mealPreference"] {
  const next = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (!next) return null;
  if (next === "NONVEG") return "NON_VEG";
  if ((MEAL_VALUES as readonly string[]).includes(next)) {
    return next as ParsedRepliesAttendance["mealPreference"];
  }
  return null;
}

/** Invert the v20 guest-list export into households. */
export function parseRepliesCsv(csv: string): ParseRepliesCsvResult {
  const rows = splitCsvRows(csv);
  if (rows.length === 0) {
    return { ok: false, error: "CSV is empty." };
  }

  const header = rows[0]!.map((cell) => cell.trim().toLowerCase());
  const index = {
    name: header.indexOf("name"),
    phone: header.indexOf("phone"),
    partySize: header.indexOf("party size"),
    notes: header.indexOf("notes"),
    ceremony: header.indexOf("ceremony"),
    attending: header.indexOf("attending"),
    meal: header.indexOf("meal"),
    allergy: header.indexOf("allergy note"),
  };
  if (
    index.name < 0 ||
    index.phone < 0 ||
    index.partySize < 0 ||
    index.ceremony < 0 ||
    index.attending < 0
  ) {
    return {
      ok: false,
      error:
        "CSV needs the guest-list columns: Name, Phone, Party size, Ceremony, Attending.",
    };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > 2000) {
    return { ok: false, error: "CSV is too large. Keep it under 2000 rows." };
  }

  const households: ParsedRepliesHousehold[] = [];
  const byKey = new Map<string, ParsedRepliesHousehold>();

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i]!;
    const line = i + 2;
    const respondentName = (row[index.name] ?? "").trim();
    if (respondentName.length < 2) {
      return { ok: false, error: `Row ${line}: household name is required.` };
    }

    const phoneRaw = (row[index.phone] ?? "").trim();
    const phone = phoneRaw || null;
    if (phone && !/^[+0-9\s-]+$/.test(phone)) {
      return { ok: false, error: `Row ${line}: phone should use digits only.` };
    }

    const partySize = Number((row[index.partySize] ?? "").trim() || "1");
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 30) {
      return {
        ok: false,
        error: `Row ${line}: party size must be a whole number from 1 to 30.`,
      };
    }

    const notes =
      index.notes >= 0 ? (row[index.notes] ?? "").trim() || null : null;
    const ceremonyLabel = (row[index.ceremony] ?? "").trim();
    const attendingRaw = (row[index.attending] ?? "").trim();

    const key = householdKey({ respondentName, phone, partySize, notes });
    let household = byKey.get(key);
    if (!household) {
      household = {
        respondentName,
        phone,
        partySize,
        notes,
        attendances: [],
      };
      byKey.set(key, household);
      households.push(household);
    } else if (
      household.respondentName !== respondentName ||
      household.partySize !== partySize
    ) {
      return {
        ok: false,
        error: `Row ${line}: household details do not match earlier rows for this phone.`,
      };
    }

    if (!ceremonyLabel && !attendingRaw) {
      continue;
    }
    if (!ceremonyLabel) {
      return { ok: false, error: `Row ${line}: ceremony name is required.` };
    }

    if (!attendingRaw) {
      return { ok: false, error: `Row ${line}: attending is required.` };
    }

    const attending = parseAttending(attendingRaw);
    if (!attending) {
      return {
        ok: false,
        error: `Row ${line}: attending must be YES, MAYBE, or NO.`,
      };
    }

    const mealRaw = index.meal >= 0 ? (row[index.meal] ?? "") : "";
    const mealPreference = attending === "YES" ? parseMeal(mealRaw) : null;
    if (attending === "YES" && !mealPreference) {
      return {
        ok: false,
        error: `Row ${line}: Coming guests need a meal (VEG, NON_VEG, JAIN, CHILD, OTHER).`,
      };
    }

    const allergyNote =
      attending === "YES" && index.allergy >= 0
        ? (row[index.allergy] ?? "").trim() || null
        : null;

    if (
      household.attendances.some(
        (attendance) =>
          attendance.ceremonyLabel.toLowerCase() === ceremonyLabel.toLowerCase(),
      )
    ) {
      return {
        ok: false,
        error: `Row ${line}: duplicate ceremony ${ceremonyLabel} for ${respondentName}.`,
      };
    }

    household.attendances.push({
      ceremonyLabel,
      attending,
      mealPreference,
      allergyNote,
    });
  }

  if (households.length === 0) {
    return { ok: false, error: "CSV has a header but no household rows." };
  }

  return { ok: true, households, rowCount: dataRows.length };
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
