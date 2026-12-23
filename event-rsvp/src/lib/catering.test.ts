import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCateringShareText,
  buildCateringSheet,
  cateringExportCsv,
  cateringToCsv,
  collectAllergyNotes,
} from "./catering";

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
    assert.equal(summaries[0]!.confirmedGuests, 6);
    assert.equal(summaries[0]!.maybeGuests, 3);
    assert.equal(summaries[0]!.meals.VEG, 4);
    assert.equal(summaries[0]!.meals.NON_VEG, 2);
    assert.equal(summaries[0]!.recommendedGuarantee, 7);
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
    assert.match(csv.split("\n")[0]!, /Capacity/);
    assert.match(csv, /Haldi,10,1,2,7,2,1,0,0,0,7,11,/);
  });
});

describe("collectAllergyNotes", () => {
  it("keeps yes/maybe allergy notes and skips declined or empty", () => {
    const allergies = collectAllergyNotes([
      {
        ceremonyId: "c1",
        ceremonyLabel: "Reception",
        attending: "YES",
        mealPreference: "VEG",
        partySize: 4,
        respondentName: "Priya",
        allergyNote: "  Nuts  ",
      },
      {
        ceremonyId: "c1",
        ceremonyLabel: "Reception",
        attending: "MAYBE",
        mealPreference: null,
        partySize: 2,
        respondentName: "Aman",
        allergyNote: "Dairy",
      },
      {
        ceremonyId: "c1",
        ceremonyLabel: "Reception",
        attending: "NO",
        mealPreference: null,
        partySize: 3,
        respondentName: "Skipped",
        allergyNote: "Shellfish",
      },
      {
        ceremonyId: "c2",
        ceremonyLabel: "Haldi",
        attending: "YES",
        mealPreference: "VEG",
        partySize: 2,
        respondentName: "Empty",
        allergyNote: "   ",
      },
    ]);

    assert.equal(allergies.length, 2);
    assert.equal(allergies[0]!.respondentName, "Aman");
    assert.equal(allergies[0]!.note, "Dairy");
    assert.equal(allergies[1]!.respondentName, "Priya");
    assert.equal(allergies[1]!.note, "Nuts");
  });

  it("appends allergy section to catering export CSV and share text", () => {
    const summaries = [
      {
        ceremonyId: "c1",
        label: "Reception",
        confirmedGuests: 4,
        maybeGuests: 0,
        declinedGuests: 0,
        meals: {
          VEG: 3,
          NON_VEG: 0,
          JAIN: 0,
          CHILD: 0,
          OTHER: 1,
          UNSPECIFIED: 0,
        },
        recommendedGuarantee: 5,
        bufferPercent: 7,
      },
    ];
    const allergies = collectAllergyNotes([
      {
        ceremonyId: "c1",
        ceremonyLabel: "Reception",
        attending: "YES",
        mealPreference: "VEG",
        partySize: 4,
        respondentName: "Priya",
        allergyNote: "Nuts",
      },
    ]);

    const csv = cateringExportCsv(summaries, allergies);
    assert.match(csv, /Recommended guarantee/);
    assert.match(csv, /Allergy note/);
    assert.match(csv, /Priya,4,YES,Nuts/);

    const text = buildCateringShareText({
      eventTitle: "Ananya & Rohan",
      summaries,
      allergies,
    });
    assert.match(text, /Catering sheet — Ananya & Rohan/);
    assert.match(text, /Other 1/);
    assert.match(text, /Unspecified 0/);
    assert.match(text, /Allergies \/ dietary notes/);
    assert.match(text, /Reception · Priya \(4\): Nuts/);
  });

  it("includes capacity and a warning on the share sheet when set", () => {
    const text = buildCateringShareText({
      eventTitle: "Ananya & Rohan",
      summaries: [
        {
          ceremonyId: "c1",
          label: "Reception",
          confirmedGuests: 112,
          maybeGuests: 3,
          declinedGuests: 0,
          meals: {
            VEG: 80,
            NON_VEG: 32,
            JAIN: 0,
            CHILD: 0,
            OTHER: 0,
            UNSPECIFIED: 0,
          },
          recommendedGuarantee: 120,
          bufferPercent: 7,
          capacity: 100,
        },
      ],
    });
    assert.match(text, /cap 100/);
    assert.match(text, /Over capacity by 12/);

    const csv = cateringToCsv([
      {
        ceremonyId: "c1",
        label: "Reception",
        confirmedGuests: 112,
        maybeGuests: 3,
        declinedGuests: 0,
        meals: {
          VEG: 80,
          NON_VEG: 32,
          JAIN: 0,
          CHILD: 0,
          OTHER: 0,
          UNSPECIFIED: 0,
        },
        recommendedGuarantee: 120,
        bufferPercent: 7,
        capacity: 100,
      },
    ]);
    assert.match(csv, /Reception,112,3,0,80,32,0,0,0,0,7,120,100/);
  });
});
