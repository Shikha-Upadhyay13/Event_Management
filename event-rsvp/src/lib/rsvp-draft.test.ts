import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  blankRsvpDrafts,
  rsvpCeremoniesStepError,
} from "./rsvp-draft";

const ceremonies = [
  { id: "sangeet", label: "Sangeet" },
  { id: "wedding", label: "Wedding" },
];

describe("rsvpCeremoniesStepError", () => {
  it("asks for an answer on every blank segment", () => {
    assert.equal(
      rsvpCeremoniesStepError(ceremonies, blankRsvpDrafts(["sangeet", "wedding"])),
      "Choose an answer for Sangeet and Wedding.",
    );
  });

  it("asks for a meal when Coming has none selected", () => {
    assert.equal(
      rsvpCeremoniesStepError(ceremonies, {
        sangeet: { attending: "YES", mealPreference: "" },
        wedding: { attending: "NO", mealPreference: "" },
      }),
      "Choose a meal for Sangeet.",
    );
  });

  it("allows a complete reply", () => {
    assert.equal(
      rsvpCeremoniesStepError(ceremonies, {
        sangeet: { attending: "YES", mealPreference: "VEG" },
        wedding: { attending: "MAYBE", mealPreference: "" },
      }),
      null,
    );
  });
});
