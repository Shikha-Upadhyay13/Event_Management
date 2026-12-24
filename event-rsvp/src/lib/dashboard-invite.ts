import { inviteReplyStatus, replyDeadlineCountdownLabel } from "@/lib/reply-deadline";

export function dashboardInviteSummary(input: {
  eventStatus: "DRAFT" | "ACTIVE" | "ARCHIVED";
  isActive: boolean | null;
  replyBy: Date | string | null | undefined;
  responseCount: number;
  now?: Date;
}): { repliesLabel: string; inviteLabel: string | null } {
  const repliesLabel =
    input.responseCount === 1
      ? "1 reply"
      : `${input.responseCount} replies`;

  if (input.eventStatus === "DRAFT") {
    return { repliesLabel, inviteLabel: "Draft — invite closed" };
  }
  if (input.eventStatus === "ARCHIVED" || input.isActive == null) {
    return { repliesLabel, inviteLabel: null };
  }

  const status = inviteReplyStatus({
    isActive: input.isActive,
    replyBy: input.replyBy ?? null,
    now: input.now,
  });
  if (!status.open) {
    return { repliesLabel, inviteLabel: status.label };
  }

  const countdown = replyDeadlineCountdownLabel(input.replyBy ?? null, input.now);
  return {
    repliesLabel,
    inviteLabel: countdown ? `Invite open · ${countdown}` : "Invite open",
  };
}
