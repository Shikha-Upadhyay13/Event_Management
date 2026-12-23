import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  inviteReplyStatus,
  isReplyDeadlinePassed,
  replyDeadlineCountdownLabel,
  replyDeadlineDaysLeft,
  replyDeadlineInstant,
  replyDeadlineReminderLine,
  validateReplyBy,
} from "./reply-deadline";

const DEC10 = "2026-12-10T00:00:00.000Z";

describe("reply deadline", () => {
  it("closes at the end of the reply-by day in IST", () => {
    assert.equal(
      replyDeadlineInstant(DEC10)?.toISOString(),
      "2026-12-10T18:30:00.000Z",
    );
  });

  it("stays open through the deadline day", () => {
    assert.equal(
      isReplyDeadlinePassed(DEC10, new Date("2026-12-10T18:29:00.000Z")),
      false,
    );
    assert.equal(
      isReplyDeadlinePassed(DEC10, new Date("2026-12-10T18:30:00.000Z")),
      true,
    );
  });

  it("never expires without a deadline", () => {
    assert.equal(isReplyDeadlinePassed(null, new Date("2100-01-01")), false);
  });
});

describe("inviteReplyStatus", () => {
  const before = new Date("2026-12-01T00:00:00.000Z");
  const after = new Date("2026-12-11T00:00:00.000Z");

  it("describes open invites with and without a deadline", () => {
    assert.deepEqual(
      inviteReplyStatus({ isActive: true, replyBy: null, now: before }),
      { open: true, label: "Accepting replies", deadlinePassed: false },
    );
    assert.equal(
      inviteReplyStatus({ isActive: true, replyBy: DEC10, now: before }).label,
      "Accepting replies until 10 Dec 2026 · 9 days left",
    );
  });

  it("closes after the deadline", () => {
    const status = inviteReplyStatus({
      isActive: true,
      replyBy: DEC10,
      now: after,
    });
    assert.equal(status.open, false);
    assert.equal(status.deadlinePassed, true);
    assert.match(status.label, /deadline 10 Dec 2026/);
  });

  it("respects the manual closed switch", () => {
    assert.equal(
      inviteReplyStatus({ isActive: false, replyBy: DEC10, now: before }).open,
      false,
    );
  });
});

describe("reply deadline countdown", () => {
  it("counts IST calendar days until the reply-by date", () => {
    assert.equal(
      replyDeadlineDaysLeft(DEC10, new Date("2026-12-01T00:00:00.000Z")),
      9,
    );
    assert.equal(
      replyDeadlineDaysLeft(DEC10, new Date("2026-12-09T18:00:00.000Z")),
      1,
    );
    assert.equal(
      replyDeadlineDaysLeft(DEC10, new Date("2026-12-10T10:00:00.000Z")),
      0,
    );
    assert.equal(
      replyDeadlineCountdownLabel(DEC10, new Date("2026-12-01T00:00:00.000Z")),
      "9 days left",
    );
    assert.equal(
      replyDeadlineCountdownLabel(DEC10, new Date("2026-12-09T18:00:00.000Z")),
      "1 day left",
    );
    assert.equal(
      replyDeadlineCountdownLabel(DEC10, new Date("2026-12-10T10:00:00.000Z")),
      "Last day to reply",
    );
    assert.equal(
      replyDeadlineCountdownLabel(DEC10, new Date("2026-12-11T00:00:00.000Z")),
      "Deadline was 10 Dec 2026",
    );
    assert.equal(replyDeadlineDaysLeft(null, new Date()), null);
  });

  it("builds a reminder line only while the deadline is still open", () => {
    assert.equal(
      replyDeadlineReminderLine(DEC10, new Date("2026-12-01T00:00:00.000Z")),
      "Please reply by 10 Dec 2026.",
    );
    assert.equal(
      replyDeadlineReminderLine(DEC10, new Date("2026-12-11T00:00:00.000Z")),
      null,
    );
    assert.equal(replyDeadlineReminderLine(null), null);
  });
});

describe("validateReplyBy", () => {
  it("allows missing values and dates before the start", () => {
    assert.equal(validateReplyBy(null, DEC10), null);
    assert.equal(validateReplyBy(DEC10, null), null);
    assert.equal(
      validateReplyBy("2026-12-05T00:00:00.000Z", "2026-12-10T00:00:00.000Z"),
      null,
    );
  });

  it("rejects a deadline after the event starts", () => {
    assert.match(
      validateReplyBy("2026-12-12T00:00:00.000Z", DEC10) ?? "",
      /on or before/,
    );
  });
});
