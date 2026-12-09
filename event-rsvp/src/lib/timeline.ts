import type { CeremonyCateringSummary } from "@/lib/catering";

export type TimelineVendor = {
  id: string;
  name: string;
  categoryLabel: string;
  phone: string | null;
  ceremonyId: string | null;
};

export type TimelineCeremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  hostNotes: string | null;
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

export function buildRunOfDayText(input: {
  eventTitle: string;
  coupleNames: string | null;
  city: string | null;
  ceremonies: TimelineCeremony[];
  summaries: CeremonyCateringSummary[];
  vendors?: TimelineVendor[];
}) {
  const lines: string[] = [];
  const vendors = input.vendors ?? [];
  lines.push(`Run of day — ${input.eventTitle}`);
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
      lines.push(`• ${time} — ${ceremony.label}${venue}${counts}`);
      if (ceremony.hostNotes) {
        lines.push(`  Note: ${ceremony.hostNotes}`);
      }
      const segmentVendors = vendors.filter(
        (vendor) => vendor.ceremonyId === ceremony.id,
      );
      for (const vendor of segmentVendors) {
        const phone = vendor.phone ? ` · ${vendor.phone}` : "";
        lines.push(
          `  Vendor: ${vendor.name} (${vendor.categoryLabel})${phone}`,
        );
      }
    }
    lines.push("");
  }

  const wholeEventVendors = vendors.filter((vendor) => !vendor.ceremonyId);
  if (wholeEventVendors.length > 0) {
    lines.push("Whole-event vendors");
    for (const vendor of wholeEventVendors) {
      const phone = vendor.phone ? ` · ${vendor.phone}` : "";
      lines.push(`• ${vendor.name} (${vendor.categoryLabel})${phone}`);
    }
  }

  return lines.join("\n").trim();
}
