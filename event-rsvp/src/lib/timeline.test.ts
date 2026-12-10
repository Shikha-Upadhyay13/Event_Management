import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCoordinatorBriefText,
  buildRunOfDayText,
} from "./timeline";

const ceremonies = [
  {
    id: "c1",
    label: "Haldi",
    venue: "Home",
    startsAt: "2026-12-12T04:30:00.000Z",
    endsAt: "2026-12-12T06:30:00.000Z",
    hostNotes: "Turmeric ready by 9",
    sortOrder: 0,
  },
];

const summaries = [
  {
    ceremonyId: "c1",
    label: "Haldi",
    confirmedGuests: 40,
    maybeGuests: 4,
    declinedGuests: 2,
    meals: {
      VEG: 20,
      NON_VEG: 15,
      JAIN: 3,
      CHILD: 2,
      OTHER: 0,
      UNSPECIFIED: 0,
    },
    recommendedGuarantee: 45,
    bufferPercent: 7,
  },
];

describe("buildRunOfDayText", () => {
  it("includes schedule and vendor dial info without host notes by default", () => {
    const text = buildRunOfDayText({
      eventTitle: "Ananya & Rohan",
      coupleNames: "Ananya & Rohan",
      city: "Delhi",
      ceremonies,
      summaries,
      vendors: [
        {
          id: "v1",
          name: "Lens & Light",
          categoryLabel: "Photography",
          phone: "9811111111",
          ceremonyId: "c1",
          hostNote: "Arrive 30 min early",
        },
      ],
    });

    assert.match(text, /Run of day — Ananya & Rohan/);
    assert.match(text, /Haldi @ Home/);
    assert.match(text, /Vendor: Lens & Light \(Photography\) · 9811111111/);
    assert.doesNotMatch(text, /Arrive 30 min early/);
  });
});

describe("buildCoordinatorBriefText", () => {
  it("adds vendor notes and day-of contacts for coordinators", () => {
    const text = buildCoordinatorBriefText({
      eventTitle: "Ananya & Rohan",
      coupleNames: "Ananya & Rohan",
      city: "Delhi",
      ceremonies,
      summaries,
      vendors: [
        {
          id: "v1",
          name: "Lens & Light",
          categoryLabel: "Photography",
          phone: "9811111111",
          ceremonyId: "c1",
          hostNote: "Arrive 30 min early",
        },
        {
          id: "v2",
          name: "Marigold Caterers",
          categoryLabel: "Catering",
          phone: null,
          ceremonyId: null,
          hostNote: null,
        },
      ],
      contacts: [
        {
          name: "Ananya",
          email: "ananya@example.com",
          role: "OWNER",
          isHost: true,
        },
        {
          name: null,
          email: "cousin@example.com",
          role: "EDITOR",
        },
      ],
    });

    assert.match(text, /Coordinator brief — Ananya & Rohan/);
    assert.match(text, /Note: Arrive 30 min early/);
    assert.match(text, /Whole-event vendors/);
    assert.match(text, /Marigold Caterers \(Catering\)/);
    assert.match(text, /Day-of contacts/);
    assert.match(
      text,
      /Ananya — OWNER · original host · ananya@example\.com/,
    );
    assert.match(text, /cousin@example\.com — EDITOR · cousin@example\.com/);
  });
});
