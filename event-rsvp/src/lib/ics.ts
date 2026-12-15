export type IcsEventInput = {
  uid: string;
  summary: string;
  startsAt: Date | string;
  endsAt?: Date | string | null;
  location?: string | null;
  description?: string | null;
};

export type CeremonyCalendarInput = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
  endsAt?: Date | string | null;
};

/** Map timed ceremonies into ICS events for host or guest download. */
export function ceremoniesToIcsEvents(input: {
  eventTitle: string;
  ceremonies: CeremonyCalendarInput[];
  descriptionPrefix?: string;
}): IcsEventInput[] {
  return input.ceremonies
    .filter((ceremony) => Boolean(ceremony.startsAt))
    .map((ceremony) => ({
      uid: `${ceremony.id}@gathercount`,
      summary: `${ceremony.label} · ${input.eventTitle}`,
      startsAt: ceremony.startsAt!,
      endsAt: ceremony.endsAt ?? null,
      location: ceremony.venue,
      description:
        input.descriptionPrefix ??
        `${ceremony.label} for ${input.eventTitle}.`,
    }));
}

function asDate(value: Date | string): Date | null {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function toIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function icsEscape(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let rest = line;
  chunks.push(rest.slice(0, 75));
  rest = rest.slice(75);
  while (rest.length > 0) {
    chunks.push(` ${rest.slice(0, 74)}`);
    rest = rest.slice(74);
  }
  return chunks.join("\r\n");
}

/** Build a multi-event .ics calendar for guest "Add to calendar". */
export function buildInviteIcs(input: {
  productId?: string;
  events: IcsEventInput[];
}): string | null {
  const valid = input.events
    .map((event) => {
      const start = asDate(event.startsAt);
      if (!start) return null;
      const end =
        (event.endsAt ? asDate(event.endsAt) : null) ??
        new Date(start.getTime() + 2 * 60 * 60 * 1000);
      return { ...event, start, end };
    })
    .filter((event): event is NonNullable<typeof event> => Boolean(event));

  if (valid.length === 0) return null;

  const stamp = toIcsUtc(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${input.productId ?? "-//GatherCount//Invite//EN"}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const event of valid) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${icsEscape(event.uid)}`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${toIcsUtc(event.start)}`);
    lines.push(`DTEND:${toIcsUtc(event.end)}`);
    lines.push(`SUMMARY:${icsEscape(event.summary)}`);
    if (event.location?.trim()) {
      lines.push(`LOCATION:${icsEscape(event.location.trim())}`);
    }
    if (event.description?.trim()) {
      lines.push(`DESCRIPTION:${icsEscape(event.description.trim())}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

export function downloadIcsFile(filename: string, contents: string) {
  const blob = new Blob([contents], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
