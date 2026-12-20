import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canPublish,
  canUnpublish,
  inviteOpenForStatus,
  repliesBlockedReason,
} from "./event-status";

describe("event status helpers", () => {
  it("only allows opening replies on active events", () => {
    assert.equal(repliesBlockedReason("ACTIVE"), null);
    assert.match(repliesBlockedReason("DRAFT") ?? "", /Publish/);
    assert.match(repliesBlockedReason("ARCHIVED") ?? "", /Restore/);
  });

  it("keeps the guest link open only for active events", () => {
    assert.equal(inviteOpenForStatus("ACTIVE"), true);
    assert.equal(inviteOpenForStatus("DRAFT"), false);
    assert.equal(inviteOpenForStatus("ARCHIVED"), false);
  });

  it("limits publish and unpublish transitions", () => {
    assert.equal(canPublish("DRAFT"), true);
    assert.equal(canPublish("ACTIVE"), false);
    assert.equal(canPublish("ARCHIVED"), false);
    assert.equal(canUnpublish("ACTIVE"), true);
    assert.equal(canUnpublish("DRAFT"), false);
    assert.equal(canUnpublish("ARCHIVED"), false);
  });
});
