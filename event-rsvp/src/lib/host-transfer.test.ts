import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { transferHostError } from "./host-transfer";

describe("transferHostError", () => {
  it("blocks non-primary hosts", () => {
    assert.equal(
      transferHostError({
        actorId: "editor",
        hostId: "host",
        targetUserId: "cohost",
        targetRole: "EDITOR",
      }),
      "Only the primary host can transfer ownership.",
    );
  });

  it("blocks transferring to self or viewers", () => {
    assert.equal(
      transferHostError({
        actorId: "host",
        hostId: "host",
        targetUserId: "host",
        targetRole: "OWNER",
      }),
      "That person is already the primary host.",
    );
    assert.equal(
      transferHostError({
        actorId: "host",
        hostId: "host",
        targetUserId: "viewer",
        targetRole: "VIEWER",
      }),
      "Promote them to editor or owner before transferring.",
    );
  });

  it("allows editor or owner co-hosts", () => {
    assert.equal(
      transferHostError({
        actorId: "host",
        hostId: "host",
        targetUserId: "cohost",
        targetRole: "EDITOR",
      }),
      null,
    );
  });
});
