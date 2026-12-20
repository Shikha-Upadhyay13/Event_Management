export type EventStatusValue = "DRAFT" | "ACTIVE" | "ARCHIVED";

export const EVENT_STATUS_LABELS: Record<EventStatusValue, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  ARCHIVED: "Archived",
};

/** Why guest replies cannot be opened for this status, or null if allowed. */
export function repliesBlockedReason(status: EventStatusValue): string | null {
  switch (status) {
    case "DRAFT":
      return "Publish the event before opening guest replies.";
    case "ARCHIVED":
      return "Restore the event before opening guest replies.";
    default:
      return null;
  }
}

/** Whether a new event or status change should leave the guest link open. */
export function inviteOpenForStatus(status: EventStatusValue): boolean {
  return status === "ACTIVE";
}

/** Draft events can be published; active ones can go back to draft. */
export function canPublish(status: EventStatusValue): boolean {
  return status === "DRAFT";
}

export function canUnpublish(status: EventStatusValue): boolean {
  return status === "ACTIVE";
}
