import { toWhatsAppDigits, waMeLink } from "@/lib/whatsapp";

export type AttendanceFilter = "ALL" | "YES" | "MAYBE" | "NO";

export const ATTENDANCE_FILTERS: Array<{
  id: AttendanceFilter;
  label: string;
}> = [
  { id: "ALL", label: "All" },
  { id: "YES", label: "Yes" },
  { id: "MAYBE", label: "Maybe" },
  { id: "NO", label: "No" },
];

export function guestNudgeMessage(input: {
  respondentName: string;
  eventTitle: string;
  inviteUrl?: string | null;
}) {
  const name = input.respondentName.trim() || "there";
  const base = `Hi ${name}, quick check-in for ${input.eventTitle}.`;
  if (input.inviteUrl?.trim()) {
    return `${base} If anything changed for your household, you can update the reply here: ${input.inviteUrl.trim()}`;
  }
  return `${base} Reply here if your plans or meal preference changed.`;
}

export function guestWhatsAppNudgeHref(input: {
  phone: string | null | undefined;
  respondentName: string;
  eventTitle: string;
  inviteUrl?: string | null;
}) {
  if (!input.phone?.trim()) return null;
  if (toWhatsAppDigits(input.phone).length < 10) return null;
  return waMeLink(
    guestNudgeMessage({
      respondentName: input.respondentName,
      eventTitle: input.eventTitle,
      inviteUrl: input.inviteUrl,
    }),
    input.phone,
  );
}

/** Household matches when any ceremony attendance equals the filter. */
export function responseMatchesAttendanceFilter(
  attendances: Array<{ attending: string }>,
  filter: AttendanceFilter,
): boolean {
  if (filter === "ALL") return true;
  return attendances.some((attendance) => attendance.attending === filter);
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
    lines.push(`Invite: ${input.inviteUrl.trim()}`, "");
  }
  for (const response of input.responses) {
    const phone = response.phone?.trim() || "no phone";
    lines.push(`- ${response.respondentName.trim() || "Guest"} · ${phone}`);
  }
  return lines.join("\n").trim();
}
