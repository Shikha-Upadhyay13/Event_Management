import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatEventDateRange,
  parseDateInput,
  validateEventDateRange,
} from "./event-dates";

describe("parseDateInput", () => {
  it("returns null for empty or invalid values", () => {
    assert.equal(parseDateInput(""), null);
    assert.equal(parseDateInput(undefined), null);
    assert.equal(parseDateInput("not-a-date"), null);
  });

  it("parses a date input", () => {
    assert.equal(
      parseDateInput("2026-12-14")?.toISOString(),
      "2026-12-14T00:00:00.000Z",
    );
  });
});

describe("validateEventDateRange", () => {
  it("allows no end date", () => {
    assert.equal(validateEventDateRange("2026-12-14", null), null);
    assert.equal(validateEventDateRange(null, null), null);
  });

  it("requires a start when an end is set", () => {
    assert.match(
      validateEventDateRange(null, "2026-12-18") ?? "",
      /start date/i,
    );
  });

  it("rejects an end before the start", () => {
    assert.match(
      validateEventDateRange("2026-12-18", "2026-12-14") ?? "",
      /before the start/i,
    );
  });

  it("accepts same-day and later ends", () => {
    assert.equal(validateEventDateRange("2026-12-14", "2026-12-14"), null);
    assert.equal(validateEventDateRange("2026-12-14", "2026-12-18"), null);
  });
});

describe("formatEventDateRange", () => {
  it("formats a single date and handles none", () => {
    assert.equal(formatEventDateRange(null, null), null);
    assert.equal(
      formatEventDateRange("2026-12-14T00:00:00.000Z", null),
      "14 Dec 2026",
    );
  });

  it("collapses same-month ranges", () => {
    assert.equal(
      formatEventDateRange("2026-12-14T00:00:00.000Z", "2026-12-18T00:00:00.000Z"),
      "14–18 Dec 2026",
    );
  });

  it("spells out cross-month and cross-year ranges", () => {
    assert.equal(
      formatEventDateRange("2026-12-28T00:00:00.000Z", "2027-01-02T00:00:00.000Z"),
      "28 Dec 2026 – 2 Jan 2027",
    );
    assert.equal(
      formatEventDateRange("2026-11-28T00:00:00.000Z", "2026-12-02T00:00:00.000Z"),
      "28 Nov 2026 – 2 Dec 2026",
    );
  });

  it("treats an equal end as a single day", () => {
    assert.equal(
      formatEventDateRange("2026-12-14T00:00:00.000Z", "2026-12-14T00:00:00.000Z"),
      "14 Dec 2026",
    );
  });
});
