import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dashboardInviteSummary } from "./dashboard-invite";

const DEC10 = "2026-12-10T00:00:00.000Z";

describe("dashboardInviteSummary", () => {
  it("shows reply counts and an open invite", () => {
    assert.deepEqual(
      dashboardInviteSummary({
        eventStatus: "ACTIVE",
        isActive: true,
        replyBy: null,
        responseCount: 4,
      }),
      { repliesLabel: "4 replies", inviteLabel: "Invite open" },
    );
    assert.equal(
      dashboardInviteSummary({
        eventStatus: "ACTIVE",
        isActive: true,
        replyBy: null,
        responseCount: 1,
      }).repliesLabel,
      "1 reply",
    );
  });

  it("adds the reply-by countdown while the deadline is open", () => {
    const summary = dashboardInviteSummary({
      eventStatus: "ACTIVE",
      isActive: true,
      replyBy: DEC10,
      responseCount: 2,
      now: new Date("2026-12-01T00:00:00.000Z"),
    });
    assert.equal(summary.inviteLabel, "Invite open · 9 days left");
  });

  it("marks drafts and closed deadlines", () => {
    assert.equal(
      dashboardInviteSummary({
        eventStatus: "DRAFT",
        isActive: false,
        replyBy: null,
        responseCount: 0,
      }).inviteLabel,
      "Draft — invite closed",
    );
    assert.match(
      dashboardInviteSummary({
        eventStatus: "ACTIVE",
        isActive: true,
        replyBy: DEC10,
        responseCount: 2,
        now: new Date("2026-12-11T00:00:00.000Z"),
      }).inviteLabel ?? "",
      /deadline 10 Dec 2026/,
    );
  });
});
