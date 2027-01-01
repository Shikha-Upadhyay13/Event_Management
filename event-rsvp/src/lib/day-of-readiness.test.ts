import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildReadinessSummaryText,
  computeDayOfReadiness,
} from "./day-of-readiness";

describe("computeDayOfReadiness", () => {
  it("flags an empty draft as mostly todo/warn", () => {
    const readiness = computeDayOfReadiness({
      ceremonies: [{ startsAt: null, venue: null }],
      inviteActive: true,
      responseCount: 0,
      vendorCount: 0,
      memberCount: 1,
      hasNonHostEditor: false,
      startsOn: null,
      peakGuarantee: 0,
    });

    assert.equal(readiness.totalCount, 10);
    assert.equal(
      readiness.items.find((item) => item.id === "duplicates")?.status,
      "ok",
    );
    assert.equal(
      readiness.items.find((item) => item.id === "capacity")?.status,
      "ok",
    );
    assert.ok(readiness.readyCount < 4);
    assert.equal(
      readiness.items.find((item) => item.id === "schedule")?.status,
      "todo",
    );
    assert.equal(
      readiness.items.find((item) => item.id === "invite")?.status,
      "ok",
    );
  });

  it("scores a fully prepared event as ready", () => {
    const readiness = computeDayOfReadiness({
      ceremonies: [
        {
          startsAt: "2026-12-12T04:30:00.000Z",
          venue: "Home courtyard",
        },
      ],
      inviteActive: true,
      responseCount: 12,
      vendorCount: 2,
      memberCount: 2,
      hasNonHostEditor: true,
      startsOn: "2026-12-12T00:00:00.000Z",
      peakGuarantee: 86,
    });

    assert.equal(readiness.readyCount, readiness.totalCount);
    assert.equal(readiness.scorePercent, 100);
  });

  it("warns when confirmed guests exceed a segment capacity", () => {
    const readiness = computeDayOfReadiness({
      ceremonies: [
        {
          startsAt: "2026-12-12T04:30:00.000Z",
          venue: "Home courtyard",
        },
      ],
      inviteActive: true,
      responseCount: 12,
      vendorCount: 2,
      memberCount: 2,
      hasNonHostEditor: true,
      startsOn: "2026-12-12T00:00:00.000Z",
      peakGuarantee: 86,
      capacitySegments: [
        {
          label: "Reception",
          capacity: 100,
          confirmedGuests: 112,
          maybeGuests: 3,
        },
      ],
    });

    const item = readiness.items.find((entry) => entry.id === "capacity");
    assert.equal(item?.status, "warn");
    assert.match(item?.detail ?? "", /Over capacity: Reception/);
    assert.equal(item?.tab, "catering");
  });

  it("warns when extra replies share a phone", () => {
    const readiness = computeDayOfReadiness({
      ceremonies: [
        {
          startsAt: "2026-12-12T04:30:00.000Z",
          venue: "Home courtyard",
        },
      ],
      inviteActive: true,
      responseCount: 12,
      vendorCount: 2,
      memberCount: 2,
      hasNonHostEditor: true,
      startsOn: "2026-12-12T00:00:00.000Z",
      peakGuarantee: 86,
      duplicatePhoneExtras: 2,
    });

    const item = readiness.items.find((entry) => entry.id === "duplicates");
    assert.equal(item?.status, "warn");
    assert.match(item?.detail ?? "", /2 extra replies share a phone/);
    assert.equal(item?.tab, "replies");
    assert.ok(readiness.readyCount < readiness.totalCount);
  });
});

describe("buildReadinessSummaryText", () => {
  it("formats a WhatsApp-friendly checklist", () => {
    const readiness = computeDayOfReadiness({
      ceremonies: [
        {
          startsAt: "2026-12-12T04:30:00.000Z",
          venue: "Home courtyard",
        },
      ],
      inviteActive: true,
      responseCount: 3,
      vendorCount: 0,
      memberCount: 1,
      hasNonHostEditor: false,
      startsOn: "2026-12-12T00:00:00.000Z",
      peakGuarantee: 40,
    });

    const text = buildReadinessSummaryText({
      eventTitle: "Ananya & Rohan",
      readiness,
    });

    assert.match(text, /Day-of readiness — Ananya & Rohan/);
    assert.match(text, /✓ Segment times set/);
    assert.match(text, /! Vendors on the roster/);
  });
});
