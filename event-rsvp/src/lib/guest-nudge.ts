import { toWhatsAppDigits, waMeLink } from "@/lib/whatsapp";

export type AttendanceFilter = "ALL" | "YES" | "MAYBE" | "NO" | "NONE";

export const ATTENDANCE_FILTERS: Array<{
  id: AttendanceFilter;
  label: string;
}> = [
  { id: "ALL", label: "All" },
  { id: "YES", label: "Yes" },
  { id: "MAYBE", label: "Maybe" },
  { id: "NO", label: "No" },
  { id: "NONE", label: "No answer" },
];

export function guestNudgeMessage(input: {
  respondentName: string;
  eventTitle: string;
  inviteUrl?: string | null;
  /** Optional "Please reply by …" line when a deadline is still open. */
  replyByLine?: string | null;
}) {
  const name = input.respondentName.trim() || "there";
  const base = `Hi ${name}, quick check-in for ${input.eventTitle}.`;
  const deadline = input.replyByLine?.trim();
  const deadlineBit = deadline ? ` ${deadline}` : "";
  if (input.inviteUrl?.trim()) {
    return `${base}${deadlineBit} If anything changed for your household, you can update the reply here: ${input.inviteUrl.trim()}`;
  }
  return `${base}${deadlineBit} Reply here if your plans or meal preference changed.`;
}

export function guestWhatsAppNudgeHref(input: {
  phone: string | null | undefined;
  respondentName: string;
  eventTitle: string;
  inviteUrl?: string | null;
  replyByLine?: string | null;
}) {
  if (!input.phone?.trim()) return null;
  if (toWhatsAppDigits(input.phone).length < 10) return null;
  return waMeLink(
    guestNudgeMessage({
      respondentName: input.respondentName,
      eventTitle: input.eventTitle,
      inviteUrl: input.inviteUrl,
      replyByLine: input.replyByLine,
    }),
    input.phone,
  );
}

/** Segment ids (in the given order) the household has no answer for. */
export function unansweredCeremonyIds(
  attendances: Array<{ ceremonyId?: string }>,
  ceremonyIds: string[],
): string[] {
  const answered = new Set(attendances.map((attendance) => attendance.ceremonyId));
  return ceremonyIds.filter((id) => !answered.has(id));
}

/**
 * Household matches when a ceremony attendance equals the filter. With a
 * ceremonyId, only that segment's answer counts; "ALL" always matches.
 * "NONE" matches households missing an answer for the chosen segment, or for
 * any of `ceremonyIds` when no segment is chosen.
 */
export function responseMatchesAttendanceFilter(
  attendances: Array<{ attending: string; ceremonyId?: string }>,
  filter: AttendanceFilter,
  ceremonyId?: string | null,
  ceremonyIds: string[] = [],
): boolean {
  if (filter === "ALL") return true;
  if (filter === "NONE") {
    const targets = ceremonyId ? [ceremonyId] : ceremonyIds;
    return unansweredCeremonyIds(attendances, targets).length > 0;
  }
  return attendances.some(
    (attendance) =>
      attendance.attending === filter &&
      (!ceremonyId || attendance.ceremonyId === ceremonyId),
  );
}

/** Match Replies search by household name or phone digits. */
export function responseMatchesQuery(
  response: { respondentName: string; phone: string | null | undefined },
  query: string,
): boolean {
  const q = query.trim();
  if (!q) return true;

  if (response.respondentName.toLowerCase().includes(q.toLowerCase())) {
    return true;
  }

  const queryDigits = toWhatsAppDigits(q);
  if (!queryDigits) return false;
  const phoneDigits = response.phone ? toWhatsAppDigits(response.phone) : "";
  return phoneDigits.includes(queryDigits);
}

export function responsesWithNudgePhone<
  T extends { phone: string | null | undefined },
>(responses: T[]): T[] {
  return responses.filter(
    (response) =>
      Boolean(response.phone?.trim()) &&
      toWhatsAppDigits(response.phone!).length >= 10,
  );
}

/** Plain checklist hosts can paste into Notes / WhatsApp. */
export function buildBulkNudgeListText(input: {
  eventTitle: string;
  inviteUrl?: string | null;
  filterLabel: string;
  replyByLine?: string | null;
  responses: Array<{
    respondentName: string;
    phone: string | null | undefined;
  }>;
}) {
  const lines = [
    `Check-in list — ${input.eventTitle}`,
    `Filter: ${input.filterLabel}`,
    "",
  ];
  if (input.inviteUrl?.trim()) {
    lines.push(`Invite: ${input.inviteUrl.trim()}`);
  }
  if (input.replyByLine?.trim()) {
    lines.push(input.replyByLine.trim());
  }
  if (input.inviteUrl?.trim() || input.replyByLine?.trim()) {
    lines.push("");
  }
  for (const response of input.responses) {
    const phone = response.phone?.trim() || "no phone";
    lines.push(`- ${response.respondentName.trim() || "Guest"} · ${phone}`);
  }
  return lines.join("\n").trim();
}
