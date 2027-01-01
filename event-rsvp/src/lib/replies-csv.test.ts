import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseRepliesCsv, repliesToCsv } from "./replies-csv";

describe("repliesToCsv", () => {
  it("exports a header and one row per attendance", () => {
    const csv = repliesToCsv([
      {
        respondentName: "Ananya, host",
        phone: "+91 98765",
        partySize: 3,
        notes: 'Needs "aisle" seat',
        updatedAt: "2026-12-14T10:00:00.000Z",
        attendances: [
          {
            ceremonyLabel: "Haldi",
            attending: "YES",
            mealPreference: "VEG",
            allergyNote: null,
          },
          {
            ceremonyLabel: "Reception",
            attending: "MAYBE",
            mealPreference: null,
            allergyNote: "Nuts",
          },
        ],
      },
    ]);

    const lines = csv.split("\n");
    assert.equal(lines.length, 3);
    assert.match(lines[0]!, /^Name,Phone,Party size/);
    assert.match(lines[1]!, /"Ananya, host"/);
    assert.match(lines[1]!, /Haldi,YES,VEG,/);
    assert.match(lines[2]!, /Reception,MAYBE,,Nuts/);
    assert.match(lines[1]!, /""aisle""/);
  });

  it("emits a household row when there are no attendances", () => {
    const csv = repliesToCsv([
      {
        respondentName: "Rohan",
        phone: null,
        partySize: 1,
        notes: null,
        updatedAt: "2026-12-14T11:00:00.000Z",
        attendances: [],
      },
    ]);
    const lines = csv.split("\n");
    assert.equal(lines.length, 2);
    assert.match(lines[1]!, /^Rohan,,1,,/);
  });
});

describe("parseRepliesCsv", () => {
  it("round-trips exported households including quoted fields", () => {
    const csv = repliesToCsv([
      {
        respondentName: "Ananya, host",
        phone: "+91 98765 43210",
        partySize: 3,
        notes: 'Needs "aisle" seat',
        updatedAt: "2026-12-14T10:00:00.000Z",
        attendances: [
          {
            ceremonyLabel: "Haldi",
            attending: "YES",
            mealPreference: "VEG",
            allergyNote: null,
          },
          {
            ceremonyLabel: "Reception",
            attending: "MAYBE",
            mealPreference: null,
            allergyNote: "Nuts",
          },
        ],
      },
    ]);

    const parsed = parseRepliesCsv(csv);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.households.length, 1);
    assert.equal(parsed.households[0]!.respondentName, "Ananya, host");
    assert.equal(parsed.households[0]!.phone, "+91 98765 43210");
    assert.equal(parsed.households[0]!.notes, 'Needs "aisle" seat');
    assert.equal(parsed.households[0]!.attendances.length, 2);
    assert.equal(parsed.households[0]!.attendances[0]!.mealPreference, "VEG");
    assert.equal(parsed.households[0]!.attendances[1]!.attending, "MAYBE");
  });

  it("groups rows by phone and rejects Coming without a meal", () => {
    const missingMeal = parseRepliesCsv(
      [
        "Name,Phone,Party size,Notes,Updated at,Ceremony,Attending,Meal,Allergy note",
        "Priya,+9198,2,,2026-12-14T10:00:00.000Z,Haldi,YES,,",
      ].join("\n"),
    );
    assert.equal(missingMeal.ok, false);

    const grouped = parseRepliesCsv(
      [
        "Name,Phone,Party size,Notes,Updated at,Ceremony,Attending,Meal,Allergy note",
        "Priya,+919876543210,2,,2026-12-14T10:00:00.000Z,Haldi,YES,VEG,",
        "Priya,+919876543210,2,,2026-12-14T10:00:00.000Z,Reception,NO,,",
      ].join("\n"),
    );
    assert.equal(grouped.ok, true);
    if (!grouped.ok) return;
    assert.equal(grouped.households.length, 1);
    assert.equal(grouped.households[0]!.attendances.length, 2);
  });

  it("groups rows that write the same phone differently", () => {
    const grouped = parseRepliesCsv(
      [
        "Name,Phone,Party size,Notes,Updated at,Ceremony,Attending,Meal,Allergy note",
        "Priya,+91 98765 43210,2,,2026-12-14T10:00:00.000Z,Haldi,YES,VEG,",
        "Priya,9876543210,2,,2026-12-14T10:00:00.000Z,Reception,NO,,",
      ].join("\n"),
    );
    assert.equal(grouped.ok, true);
    if (!grouped.ok) return;
    assert.equal(grouped.households.length, 1);
    assert.equal(grouped.households[0]!.attendances.length, 2);
  });

  it("rejects a ceremony row with no attending value", () => {
    const parsed = parseRepliesCsv(
      [
        "Name,Phone,Party size,Notes,Updated at,Ceremony,Attending,Meal,Allergy note",
        "Priya,+919876543210,2,,2026-12-14T10:00:00.000Z,Haldi,,VEG,",
      ].join("\n"),
    );
    assert.equal(parsed.ok, false);
    if (parsed.ok) return;
    assert.match(parsed.error, /attending is required/);
  });

  it("keeps only the segments named in the CSV", () => {
    const parsed = parseRepliesCsv(
      [
        "Name,Phone,Party size,Notes,Updated at,Ceremony,Attending,Meal,Allergy note",
        "Priya,+919876543210,2,,2026-12-14T10:00:00.000Z,Haldi,YES,VEG,",
      ].join("\n"),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.households[0]!.attendances.length, 1);
    assert.equal(parsed.households[0]!.attendances[0]!.ceremonyLabel, "Haldi");
  });
});
