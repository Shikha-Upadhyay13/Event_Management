import { formatEventDateRange, type DateInput } from "./event-dates";

/** Events default to Asia/Kolkata, so deadlines close at midnight IST. */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value: DateInput): Date | null {
  if (!value) return null;
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * `replyBy` is a date-only value stored at UTC midnight. Replies stay open
 * through the end of that calendar day in IST.
 */
export function replyDeadlineInstant(replyBy: DateInput): Date | null {
  const date = toDate(replyBy);
  if (!date) return null;
  const dayStartUtc = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return new Date(dayStartUtc + DAY_MS - IST_OFFSET_MS);
}

export function isReplyDeadlinePassed(
  replyBy: DateInput,
  now: Date = new Date(),
): boolean {
  const deadline = replyDeadlineInstant(replyBy);
  if (!deadline) return false;
  return now.getTime() >= deadline.getTime();
}

export function replyDeadlineLabel(replyBy: DateInput): string | null {
  return formatEventDateRange(replyBy, null);
}

/** IST calendar date for an instant, as UTC midnight of that day. */
function istCalendarUtcMidnight(now: Date): number {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  return Date.UTC(
    ist.getUTCFullYear(),
    ist.getUTCMonth(),
    ist.getUTCDate(),
  );
}

function replyByUtcMidnight(replyBy: DateInput): number | null {
  const date = toDate(replyBy);
  if (!date) return null;
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

/**
 * Whole IST calendar days until the reply-by date.
 * 0 = last day; negative = past; null = no deadline.
 */
export function replyDeadlineDaysLeft(
  replyBy: DateInput,
  now: Date = new Date(),
): number | null {
  const deadlineDay = replyByUtcMidnight(replyBy);
  if (deadlineDay === null) return null;
  return Math.round((deadlineDay - istCalendarUtcMidnight(now)) / DAY_MS);
}

/** Host-facing countdown, e.g. "3 days left", "Last day to reply". */
export function replyDeadlineCountdownLabel(
  replyBy: DateInput,
  now: Date = new Date(),
): string | null {
  const days = replyDeadlineDaysLeft(replyBy, now);
  if (days === null) return null;
  if (days < 0) {
    const label = replyDeadlineLabel(replyBy);
    return label ? `Deadline was ${label}` : "Deadline passed";
  }
  if (days === 0) return "Last day to reply";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

/** Guest-facing line for nudges; omitted once the deadline has passed. */
export function replyDeadlineReminderLine(
  replyBy: DateInput,
  now: Date = new Date(),
): string | null {
  if (!replyBy || isReplyDeadlinePassed(replyBy, now)) return null;
  const label = replyDeadlineLabel(replyBy);
  return label ? `Please reply by ${label}.` : null;
}

export type InviteReplyStatus = {
  open: boolean;
  /** Short host-facing label, e.g. "Accepting replies until 10 Dec 2026". */
  label: string;
  deadlinePassed: boolean;
};

export function inviteReplyStatus(input: {
  isActive: boolean;
  replyBy: DateInput;
  now?: Date;
}): InviteReplyStatus {
  const deadlinePassed = isReplyDeadlinePassed(input.replyBy, input.now);
  const dateLabel = replyDeadlineLabel(input.replyBy);
  if (!input.isActive) {
    return { open: false, label: "Closed", deadlinePassed };
  }
  if (deadlinePassed) {
    return {
      open: false,
      label: dateLabel ? `Closed — deadline ${dateLabel}` : "Closed",
      deadlinePassed,
    };
  }
  const countdown = replyDeadlineCountdownLabel(input.replyBy, input.now);
  if (dateLabel && countdown) {
    return {
      open: true,
      label: `Accepting replies until ${dateLabel} · ${countdown}`,
      deadlinePassed,
    };
  }
  return {
    open: true,
    label: dateLabel
      ? `Accepting replies until ${dateLabel}`
      : "Accepting replies",
    deadlinePassed,
  };
}

/** Reply-by must not fall after the event starts (when a start is set). */
export function validateReplyBy(
  replyBy: DateInput,
  startsOn: DateInput,
): string | null {
  const reply = toDate(replyBy);
  const start = toDate(startsOn);
  if (!reply || !start) return null;
  if (reply.getTime() > start.getTime()) {
    return "Reply-by date should be on or before the event start.";
  }
  return null;
}
