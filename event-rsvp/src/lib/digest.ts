export type DigestAttendance = {
  ceremonyLabel: string;
  attending: string;
  mealPreference: string | null;
};

export type DigestResponse = {
  respondentName: string;
  partySize: number;
  phone: string | null;
  notes: string | null;
  attendances: DigestAttendance[];
};

export function buildReplyDigest(input: {
  eventTitle: string;
  coupleNames?: string | null;
  responses: DigestResponse[];
}): string {
  const header = [
    `GatherCount reply summary`,
    input.eventTitle,
    input.coupleNames ? `Couple: ${input.coupleNames}` : null,
    `${input.responses.length} household ${input.responses.length === 1 ? "reply" : "replies"}`,
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");

  if (input.responses.length === 0) {
    return `${header}No replies yet.`;
  }

  const body = input.responses
    .map((response, index) => {
      const lines = [
        `${index + 1}. ${response.respondentName} — ${response.partySize} ${
          response.partySize === 1 ? "person" : "people"
        }${response.phone ? ` (${response.phone})` : ""}`,
      ];
      for (const attendance of response.attendances) {
        const meal =
          attendance.attending === "YES" && attendance.mealPreference
            ? ` · ${attendance.mealPreference}`
            : "";
        lines.push(`   • ${attendance.ceremonyLabel}: ${attendance.attending}${meal}`);
      }
      if (response.notes) {
        lines.push(`   Note: ${response.notes}`);
      }
      return lines.join("\n");
    })
    .join("\n\n");

  return `${header}${body}`;
}
