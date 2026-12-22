import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  effectiveMaxPartySize,
  parseMaxPartySize,
  validatePartySize,
} from "./party-size";

describe("party size limit", () => {
  it("falls back to the ceiling when no valid limit is set", () => {
    assert.equal(effectiveMaxPartySize(null), 30);
    assert.equal(effectiveMaxPartySize(undefined), 30);
    assert.equal(effectiveMaxPartySize(0), 30);
    assert.equal(effectiveMaxPartySize(99), 30);
    assert.equal(effectiveMaxPartySize(6), 6);
  });

  it("allows households up to the limit and rejects larger ones", () => {
    assert.equal(validatePartySize(4, 4), null);
    assert.equal(validatePartySize(1, null), null);
    assert.equal(validatePartySize(30, null), null);
    assert.match(validatePartySize(5, 4) ?? "", /up to 4/);
    assert.match(validatePartySize(2, 1) ?? "", /one guest/);
  });

  it("parses the host field", () => {
    assert.deepEqual(parseMaxPartySize(""), { ok: true, value: null });
    assert.deepEqual(parseMaxPartySize("  "), { ok: true, value: null });
    assert.deepEqual(parseMaxPartySize(undefined), { ok: true, value: null });
    assert.deepEqual(parseMaxPartySize("5"), { ok: true, value: 5 });
    assert.equal(parseMaxPartySize("0").ok, false);
    assert.equal(parseMaxPartySize("31").ok, false);
    assert.equal(parseMaxPartySize("2.5").ok, false);
    assert.equal(parseMaxPartySize("abc").ok, false);
  });
});
