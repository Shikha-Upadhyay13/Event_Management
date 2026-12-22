import { capacityStatus } from "@/lib/capacity";
import type { CeremonyCateringSummary } from "@/lib/catering";

export type TimelineVendor = {
  id: string;
  name: string;
  categoryLabel: string;
  phone: string | null;
  ceremonyId: string | null;
  hostNote?: string | null;
};

export type TimelineContact = {
  name: string | null;
  email: string;
  role: string;
  isHost?: boolean;
};

export type TimelineCeremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  hostNotes: string | null;
  capacity?: number | null;
  sortOrder: number;
};

function asDate(value: Date | string | null) {
  if (!value) return null;
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date;
}

export function sortCeremoniesForTimeline(ceremonies: TimelineCeremony[]) {
  return [...ceremonies].sort((a, b) => {
    const aStart = asDate(a.startsAt)?.getTime() ?? Number.POSITIVE_INFINITY;
    const bStart = asDate(b.startsAt)?.getTime() ?? Number.POSITIVE_INFINITY;
    if (aStart !== bStart) return aStart - bStart;
    return a.sortOrder - b.sortOrder;
  });
}

export function groupCeremoniesByDay(ceremonies: TimelineCeremony[]) {
  const sorted = sortCeremoniesForTimeline(ceremonies);
  const groups: Array<{ key: string; label: string; items: TimelineCeremony[] }> =
    [];

  for (const ceremony of sorted) {
    const start = asDate(ceremony.startsAt);
    const key = start
      ? `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`
      : "unscheduled";
    const label = start
      ? start.toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "Time not set yet";

    const existing = groups.find((group) => group.key === key);
    if (existing) {
      existing.items.push(ceremony);
    } else {
      groups.push({ key, label, items: [ceremony] });
    }
  }

  return groups;
}

export function formatCeremonyTimeRange(
  startsAt: Date | string | null,
  endsAt: Date | string | null,
) {
  const start = asDate(startsAt);
  if (!start) return "Time TBD";
  const startLabel = start.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
  const end = asDate(endsAt);
  if (!end) return startLabel;
  const endLabel = end.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${startLabel} – ${endLabel}`;
}

function appendVendorLines(
  lines: string[],
  vendor: TimelineVendor,
  opts: { includeNotes: boolean; prefix: string; noteIndent: string },
) {
  const phone = vendor.phone ? ` · ${vendor.phone}` : "";
  lines.push(
    `${opts.prefix}${vendor.name} (${vendor.categoryLabel})${phone}`,
  );
  if (opts.includeNotes && vendor.hostNote) {
    lines.push(`${opts.noteIndent}Note: ${vendor.hostNote}`);
  }
}

export function buildRunOfDayText(input: {
  eventTitle: string;
  coupleNames: string | null;
  city: string | null;
  ceremonies: TimelineCeremony[];
  summaries: CeremonyCateringSummary[];
  vendors?: TimelineVendor[];
  includeVendorNotes?: boolean;
  heading?: string;
}) {
  const lines: string[] = [];
  const vendors = input.vendors ?? [];
  const includeNotes = Boolean(input.includeVendorNotes);
  lines.push(input.heading ?? `Run of day — ${input.eventTitle}`);
  if (input.coupleNames || input.city) {
    lines.push(
      [input.coupleNames, input.city].filter(Boolean).join(" · ") as string,
    );
  }
  lines.push("");

  const groups = groupCeremoniesByDay(input.ceremonies);
  for (const group of groups) {
    lines.push(group.label);
    for (const ceremony of group.items) {
      const summary = input.summaries.find(
        (item) => item.ceremonyId === ceremony.id,
      );
      const time = formatCeremonyTimeRange(ceremony.startsAt, ceremony.endsAt);
      const venue = ceremony.venue ? ` @ ${ceremony.venue}` : "";
      const counts = summary
        ? ` · ${summary.confirmedGuests} yes / ${summary.maybeGuests} maybe`
        : "";
      const seats = capacityStatus(
        ceremony.capacity,
        summary?.confirmedGuests ?? 0,
        summary?.maybeGuests ?? 0,
      );
      const cap = seats.capacity ? ` · cap ${seats.capacity}` : "";
      lines.push(`• ${time} — ${ceremony.label}${venue}${counts}${cap}`);
      if (seats.warning && (seats.state === "over" || seats.state === "maybe_over")) {
        lines.push(`  Capacity: ${seats.warning}`);
      }
      if (ceremony.hostNotes) {
        lines.push(`  Note: ${ceremony.hostNotes}`);
      }
      const segmentVendors = vendors.filter(
        (vendor) => vendor.ceremonyId === ceremony.id,
      );
      for (const vendor of segmentVendors) {
        appendVendorLines(lines, vendor, {
          includeNotes,
          prefix: "  Vendor: ",
          noteIndent: "    ",
        });
      }
    }
    lines.push("");
  }

  const wholeEventVendors = vendors.filter((vendor) => !vendor.ceremonyId);
  if (wholeEventVendors.length > 0) {
    lines.push("Whole-event vendors");
    for (const vendor of wholeEventVendors) {
      appendVendorLines(lines, vendor, {
        includeNotes,
        prefix: "• ",
        noteIndent: "  ",
      });
    }
  }

  return lines.join("\n").trim();
}

export function buildCoordinatorBriefText(input: {
  eventTitle: string;
  coupleNames: string | null;
  city: string | null;
  ceremonies: TimelineCeremony[];
  summaries: CeremonyCateringSummary[];
  vendors?: TimelineVendor[];
  contacts?: TimelineContact[];
}) {
  const lines: string[] = [
    buildRunOfDayText({
      ...input,
      includeVendorNotes: true,
      heading: `Coordinator brief — ${input.eventTitle}`,
    }),
  ];

  const contacts = input.contacts ?? [];
  if (contacts.length > 0) {
    lines.push("");
    lines.push("Day-of contacts");
    for (const contact of contacts) {
      const label = contact.name?.trim() || contact.email;
      const hostTag = contact.isHost ? " · primary host" : "";
      lines.push(
        `• ${label} — ${contact.role}${hostTag} · ${contact.email}`,
      );
    }
  }

  return lines.join("\n").trim();
}
