import { capacityStatus } from "@/lib/capacity";

export type ReadinessTab =
  | "timeline"
  | "ceremonies"
  | "invite"
  | "catering"
  | "vendors"
  | "team"
  | "overview"
  | "replies";

export type ReadinessItem = {
  id: string;
  label: string;
  detail: string;
  status: "ok" | "warn" | "todo";
  tab: ReadinessTab;
};

export type DayOfReadiness = {
  items: ReadinessItem[];
  readyCount: number;
  totalCount: number;
  scorePercent: number;
};

export type DayOfReadinessInput = {
  ceremonies: Array<{
    startsAt: Date | string | null;
    venue: string | null;
  }>;
  inviteActive: boolean | null;
  responseCount: number;
  vendorCount: number;
  memberCount: number;
  hasNonHostEditor: boolean;
  startsOn: Date | string | null;
  peakGuarantee: number;
  /** Per-segment seats vs RSVP counts. Capacity is optional. */
  capacitySegments?: Array<{
    label: string;
    capacity?: number | null;
    confirmedGuests: number;
    maybeGuests: number;
  }>;
  /** Extra replies that share a phone with another household. */
  duplicatePhoneExtras?: number;
};

function duplicatePhoneReadinessItem(extras: number): ReadinessItem {
  if (extras <= 0) {
    return {
      id: "duplicates",
      label: "One reply per phone",
      detail: "No duplicate phone numbers.",
      status: "ok",
      tab: "replies",
    };
  }
  return {
    id: "duplicates",
    label: "One reply per phone",
    detail: `${extras} extra ${extras === 1 ? "reply shares" : "replies share"} a phone. Delete them on Replies so plate counts stay accurate.`,
    status: "warn",
    tab: "replies",
  };
}

function capacityReadinessItem(
  segments: NonNullable<DayOfReadinessInput["capacitySegments"]>,
): ReadinessItem {
  const withCapacity = segments.filter(
    (segment) => capacityStatus(segment.capacity, 0, 0).capacity != null,
  );
  if (withCapacity.length === 0) {
    return {
      id: "capacity",
      label: "Venue seats vs replies",
      detail: "No seat capacities set — optional, add them on Ceremonies.",
      status: "ok",
      tab: "ceremonies",
    };
  }

  const flagged = withCapacity
    .map((segment) => ({
      segment,
      seats: capacityStatus(
        segment.capacity,
        segment.confirmedGuests,
        segment.maybeGuests,
      ),
    }))
    .filter(
      (row) =>
        row.seats.state === "over" ||
        row.seats.state === "maybe_over" ||
        row.seats.state === "near",
    );

  if (flagged.length === 0) {
    return {
      id: "capacity",
      label: "Venue seats vs replies",
      detail: `All ${withCapacity.length} segment${withCapacity.length === 1 ? "" : "s"} with a capacity are within seats.`,
      status: "ok",
      tab: "catering",
    };
  }

  const over = flagged.filter((row) => row.seats.state === "over");
  const names = flagged.map((row) => row.segment.label).join(", ");
  return {
    id: "capacity",
    label: "Venue seats vs replies",
    detail:
      over.length > 0
        ? `Over capacity: ${over.map((row) => row.segment.label).join(", ")}.`
        : `Watch seats on ${names}.`,
    status: "warn",
    tab: "catering",
  };
}

function hasValue(value: Date | string | null) {
  if (!value) return false;
  if (typeof value === "string") {
    return value.trim().length > 0 && !Number.isNaN(new Date(value).getTime());
  }
  return !Number.isNaN(value.getTime());
}

export function computeDayOfReadiness(
  input: DayOfReadinessInput,
): DayOfReadiness {
  const ceremonyCount = input.ceremonies.length;
  const timedCount = input.ceremonies.filter((ceremony) =>
    hasValue(ceremony.startsAt),
  ).length;
  const venueOnTimed = input.ceremonies.filter(
    (ceremony) => hasValue(ceremony.startsAt) && Boolean(ceremony.venue?.trim()),
  ).length;
  const hasEventDate =
    hasValue(input.startsOn) ||
    input.ceremonies.some((ceremony) => hasValue(ceremony.startsAt));

  const items: ReadinessItem[] = [
    {
      id: "schedule",
      label: "Segment times set",
      detail:
        ceremonyCount === 0
          ? "Add at least one ceremony or segment."
          : timedCount === ceremonyCount
            ? `All ${ceremonyCount} segments have a start time.`
            : `${timedCount} of ${ceremonyCount} segments have a start time.`,
      status:
        ceremonyCount === 0
          ? "todo"
          : timedCount === ceremonyCount
            ? "ok"
            : timedCount === 0
              ? "todo"
              : "warn",
      tab: "ceremonies",
    },
    {
      id: "venues",
      label: "Venues on timed segments",
      detail:
        timedCount === 0
          ? "Set start times first, then add venues."
          : venueOnTimed === timedCount
            ? "Every timed segment has a venue."
            : `${venueOnTimed} of ${timedCount} timed segments have a venue.`,
      status:
        timedCount === 0
          ? "todo"
          : venueOnTimed === timedCount
            ? "ok"
            : "warn",
      tab: "ceremonies",
    },
    {
      id: "date",
      label: "Event date on the calendar",
      detail: hasEventDate
        ? "A start date or ceremony time is set."
        : "Set the event date or a ceremony start time.",
      status: hasEventDate ? "ok" : "todo",
      tab: "overview",
    },
    {
      id: "invite",
      label: "Invite accepting replies",
      detail:
        input.inviteActive == null
          ? "Create an invite link for guests."
          : input.inviteActive
            ? "Guest invite is open."
            : "Invite is closed — reopen it if you still need replies.",
      status:
        input.inviteActive == null
          ? "todo"
          : input.inviteActive
            ? "ok"
            : "warn",
      tab: "invite",
    },
    {
      id: "replies",
      label: "Household replies in",
      detail:
        input.responseCount === 0
          ? "No household replies yet — share the invite."
          : `${input.responseCount} household${input.responseCount === 1 ? "" : "s"} replied.`,
      status: input.responseCount > 0 ? "ok" : "todo",
      tab: "invite",
    },
    capacityReadinessItem(input.capacitySegments ?? []),
    duplicatePhoneReadinessItem(input.duplicatePhoneExtras ?? 0),
    {
      id: "catering",
      label: "Plate counts available",
      detail:
        input.peakGuarantee > 0
          ? `Peak recommended guarantee is ${input.peakGuarantee} plates.`
          : "Waiting on confirmed or maybe RSVPs for plate counts.",
      status: input.peakGuarantee > 0 ? "ok" : "warn",
      tab: "catering",
    },
    {
      id: "vendors",
      label: "Vendors on the roster",
      detail:
        input.vendorCount === 0
          ? "Pin at least one vendor for day-of dialing."
          : `${input.vendorCount} vendor${input.vendorCount === 1 ? "" : "s"} pinned.`,
      status: input.vendorCount > 0 ? "ok" : "warn",
      tab: "vendors",
    },
    {
      id: "team",
      label: "Day-of backup on the team",
      detail: input.hasNonHostEditor
        ? "At least one co-host editor can help run the day."
        : input.memberCount <= 1
          ? "Invite a co-host so someone else can access the brief."
          : "Team has viewers only — add an editor if you need backup.",
      status: input.hasNonHostEditor
        ? "ok"
        : input.memberCount <= 1
          ? "warn"
          : "warn",
      tab: "team",
    },
  ];

  const readyCount = items.filter((item) => item.status === "ok").length;
  const totalCount = items.length;

  return {
    items,
    readyCount,
    totalCount,
    scorePercent: Math.round((readyCount / totalCount) * 100),
  };
}

export function buildReadinessSummaryText(input: {
  eventTitle: string;
  readiness: DayOfReadiness;
}) {
  const lines = [
    `Day-of readiness — ${input.eventTitle}`,
    `${input.readiness.readyCount}/${input.readiness.totalCount} ready (${input.readiness.scorePercent}%)`,
    "",
  ];

  for (const item of input.readiness.items) {
    const mark =
      item.status === "ok" ? "✓" : item.status === "warn" ? "!" : "·";
    lines.push(`${mark} ${item.label} — ${item.detail}`);
  }

  return lines.join("\n").trim();
}
