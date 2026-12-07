import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildReplyDigest } from "./digest";

describe("buildReplyDigest", () => {
  it("formats households for WhatsApp paste", () => {
    const text = buildReplyDigest({
      eventTitle: "Ananya & Rohan",
      coupleNames: "Ananya & Rohan",
      responses: [
        {
          respondentName: "Priya",
          partySize: 2,
          phone: "9999999999",
          notes: "Arriving late",
          attendances: [
            {
              ceremonyLabel: "Sangeet",
              attending: "YES",
              mealPreference: "VEG",
            },
            {
              ceremonyLabel: "Wedding",
              attending: "MAYBE",
              mealPreference: null,
            },
          ],
        },
      ],
    });

    assert.match(text, /GatherCount reply summary/);
    assert.match(text, /1\. Priya — 2 people \(9999999999\)/);
    assert.match(text, /Sangeet: YES · VEG/);
    assert.match(text, /Note: Arriving late/);
  });

  it("handles empty replies", () => {
    const text = buildReplyDigest({
      eventTitle: "Test wedding",
      responses: [],
    });
    assert.match(text, /No replies yet/);
  });
});
