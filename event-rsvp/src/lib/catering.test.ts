import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCateringSheet, cateringToCsv } from "./catering";

describe("buildCateringSheet", () => {
  it("sums confirmed guests and meal preferences per ceremony", () => {
    const summaries = buildCateringSheet(
      [
        {
          ceremonyId: "c1",
          ceremonyLabel: "Reception",
          attending: "YES",
          mealPreference: "VEG",
          partySize: 4,
        },
        {
          ceremonyId: "c1",
          ceremonyLabel: "Reception",
          attending: "YES",
          mealPreference: "NON_VEG",
          partySize: 2,
        },
        {
          ceremonyId: "c1",
          ceremonyLabel: "Reception",
          attending: "MAYBE",
          mealPreference: null,
          partySize: 3,
        },
      ],
      7,
    );

    assert.equal(summaries.length, 1);
    assert.equal(summaries[0].confirmedGuests, 6);
    assert.equal(summaries[0].maybeGuests, 3);
    assert.equal(summaries[0].meals.VEG, 4);
    assert.equal(summaries[0].meals.NON_VEG, 2);
    assert.equal(summaries[0].recommendedGuarantee, 7);
  });

  it("exports a CSV header and row", () => {
    const csv = cateringToCsv([
      {
        ceremonyId: "c1",
        label: "Haldi",
        confirmedGuests: 10,
        maybeGuests: 1,
        declinedGuests: 2,
        meals: {
          VEG: 7,
          NON_VEG: 2,
          JAIN: 1,
          CHILD: 0,
          OTHER: 0,
          UNSPECIFIED: 0,
        },
        recommendedGuarantee: 11,
        bufferPercent: 7,
      },
    ]);

    assert.match(csv.split("\n")[0]!, /Recommended guarantee/);
    assert.match(csv, /Haldi,10,1,2,7,2,1,0,0,0,7,11/);
  });
});
