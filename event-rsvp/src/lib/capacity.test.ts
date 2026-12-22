import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  capacityStatus,
  normalizeCapacity,
  parseCapacityInput,
} from "./capacity";

describe("capacityStatus", () => {
  it("reports no status without a capacity", () => {
    const status = capacityStatus(null, 80, 10);
    assert.equal(status.state, "none");
    assert.equal(status.label, null);
    assert.equal(status.warning, null);
    assert.equal(capacityStatus(0, 5, 0).state, "none");
  });

  it("is ok when well under capacity", () => {
    const status = capacityStatus(200, 100, 20);
    assert.equal(status.state, "ok");
    assert.equal(status.remaining, 100);
    assert.equal(status.label, "100 / 200 seats");
    assert.equal(status.warning, null);
  });

  it("flags nearly full at 90% confirmed", () => {
    const status = capacityStatus(100, 90, 0);
    assert.equal(status.state, "near");
    assert.match(status.warning ?? "", /10 seats left/);
    assert.match(capacityStatus(100, 99, 0).warning ?? "", /1 seat left/);
  });

  it("warns when maybes could push past capacity", () => {
    const status = capacityStatus(100, 70, 40);
    assert.equal(status.state, "maybe_over");
    assert.match(status.warning ?? "", /70 confirmed \+ 40 maybe/);
  });

  it("flags over capacity on confirmed alone", () => {
    const status = capacityStatus(100, 112, 3);
    assert.equal(status.state, "over");
    assert.equal(status.remaining, -12);
    assert.match(status.warning ?? "", /Over capacity by 12/);
  });

  it("treats exactly full as nearly full, not over", () => {
    assert.equal(capacityStatus(100, 100, 0).state, "near");
    assert.equal(capacityStatus(100, 100, 5).state, "maybe_over");
  });
});

describe("capacity parsing", () => {
  it("normalizes stored values", () => {
    assert.equal(normalizeCapacity(150), 150);
    assert.equal(normalizeCapacity(null), null);
    assert.equal(normalizeCapacity(-3), null);
    assert.equal(normalizeCapacity(1.5), null);
    assert.equal(normalizeCapacity(999_999), 20_000);
  });

  it("parses the host field", () => {
    assert.deepEqual(parseCapacityInput(""), { ok: true, value: null });
    assert.deepEqual(parseCapacityInput(undefined), { ok: true, value: null });
    assert.deepEqual(parseCapacityInput(" 250 "), { ok: true, value: 250 });
    assert.equal(parseCapacityInput("0").ok, false);
    assert.equal(parseCapacityInput("20001").ok, false);
    assert.equal(parseCapacityInput("12.5").ok, false);
    assert.equal(parseCapacityInput("lots").ok, false);
  });
});
