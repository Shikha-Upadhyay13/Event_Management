import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { repliesToCsv } from "./replies-csv";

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
