import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_SESSION_EPOCH,
  currentSessionEpoch,
  tokenHasCurrentEpoch,
} from "./session-epoch";

describe("session epoch", () => {
  it("rejects tokens from before the password-login cutover", () => {
    assert.equal(tokenHasCurrentEpoch({}), false);
    assert.equal(tokenHasCurrentEpoch({ sessionEpoch: "old" }), false);
    assert.equal(
      tokenHasCurrentEpoch({ sessionEpoch: currentSessionEpoch() }),
      true,
    );
    assert.equal(currentSessionEpoch(), DEFAULT_SESSION_EPOCH);
  });
});
