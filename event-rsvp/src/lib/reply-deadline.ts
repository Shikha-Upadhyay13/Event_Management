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
