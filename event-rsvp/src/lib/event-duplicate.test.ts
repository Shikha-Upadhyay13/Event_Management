import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { duplicateEventTitle } from "./event-duplicate";

describe("duplicateEventTitle", () => {
  it("appends a copy suffix", () => {
    assert.equal(duplicateEventTitle("Aarav & Meera"), "Aarav & Meera (copy)");
  });

  it("trims surrounding whitespace", () => {
    assert.equal(duplicateEventTitle("  Sangeet night  "), "Sangeet night (copy)");
  });

  it("bumps an existing copy suffix instead of stacking", () => {
    assert.equal(duplicateEventTitle("Wedding (copy)"), "Wedding (copy 2)");
    assert.equal(duplicateEventTitle("Wedding (copy 2)"), "Wedding (copy 3)");
    assert.equal(duplicateEventTitle("Wedding (Copy 9)"), "Wedding (copy 10)");
  });

  it("keeps the result within the 120 character title limit", () => {
    const long = "x".repeat(120);
    const result = duplicateEventTitle(long);
    assert.ok(result.length <= 120);
    assert.ok(result.endsWith(" (copy)"));
    const bumped = duplicateEventTitle(result);
    assert.ok(bumped.length <= 120);
    assert.ok(bumped.endsWith(" (copy 2)"));
  });
});
