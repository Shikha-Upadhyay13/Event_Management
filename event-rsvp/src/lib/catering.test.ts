import { describe, expect, it } from "vitest";
import { buildCateringSheet, cateringToCsv } from "@/lib/catering";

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

    expect(summaries).toHaveLength(1);
    expect(summaries[0].confirmedGuests).toBe(6);
    expect(summaries[0].maybeGuests).toBe(3);
    expect(summaries[0].meals.VEG).toBe(4);
    expect(summaries[0].meals.NON_VEG).toBe(2);
    expect(summaries[0].recommendedGuarantee).toBe(7); // ceil(6 * 1.07)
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

    expect(csv.split("\n")[0]).toContain("Recommended guarantee");
    expect(csv).toContain("Haldi,10,1,2,7,2,1,0,0,0,7,11");
  });
});
