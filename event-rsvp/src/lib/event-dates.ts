export type DateInput = Date | string | null | undefined;

function toDate(value: DateInput): Date | null {
  if (!value) return null;
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/** Parse an `<input type="date">` value; empty or invalid becomes null. */
export function parseDateInput(value: string | null | undefined): Date | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return toDate(trimmed);
}

/** Returns an error message when the start/end pair is not usable. */
export function validateEventDateRange(
  startsOn: DateInput,
  endsOn: DateInput,
): string | null {
  const end = toDate(endsOn);
  if (!end) return null;
  const start = toDate(startsOn);
  if (!start) return "Add a start date before setting an end date.";
  if (end.getTime() < start.getTime()) {
    return "End date cannot be before the start date.";
  }
  return null;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Date-only values are stored at UTC midnight, so format in UTC. */
function parts(date: Date) {
  return {
    day: date.getUTCDate(),
    month: date.getUTCMonth(),
    year: date.getUTCFullYear(),
  };
}

function single(date: Date) {
  const p = parts(date);
  return `${p.day} ${MONTHS[p.month]} ${p.year}`;
}

/** "14 Dec 2026", "14–18 Dec 2026", or "28 Dec 2026 – 2 Jan 2027". */
export function formatEventDateRange(
  startsOn: DateInput,
  endsOn: DateInput,
): string | null {
  const start = toDate(startsOn);
  if (!start) return null;
  const end = toDate(endsOn);
  if (!end) return single(start);

  const s = parts(start);
  const e = parts(end);
  if (s.year === e.year && s.month === e.month && s.day === e.day) {
    return single(start);
  }
  if (s.year === e.year && s.month === e.month) {
    return `${s.day}–${e.day} ${MONTHS[s.month]} ${s.year}`;
  }
  return `${single(start)} – ${single(end)}`;
}
