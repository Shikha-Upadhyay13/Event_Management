import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { guestNudgeMessage, guestWhatsAppNudgeHref } from "./guest-nudge";

describe("guestNudgeMessage", () => {
  it("includes invite link when present", () => {
    const text = guestNudgeMessage({
      respondentName: "Priya",
      eventTitle: "Ananya & Rohan",
      inviteUrl: "https://gathercount.vercel.app/i/abc",
    });
    assert.match(text, /Priya/);
    assert.match(text, /Ananya & Rohan/);
    assert.match(text, /gathercount\.vercel\.app\/i\/abc/);
  });
});

describe("guestWhatsAppNudgeHref", () => {
  it("returns null without a usable phone", () => {
    assert.equal(
      guestWhatsAppNudgeHref({
        phone: null,
        respondentName: "Priya",
        eventTitle: "Wedding",
      }),
      null,
    );
    assert.equal(
      guestWhatsAppNudgeHref({
        phone: "123",
        respondentName: "Priya",
        eventTitle: "Wedding",
      }),
      null,
    );
  });

  it("builds a wa.me link for a valid phone", () => {
    const href = guestWhatsAppNudgeHref({
      phone: "+91 98765 43210",
      respondentName: "Priya",
      eventTitle: "Wedding",
      inviteUrl: "https://example.com/i/x",
    });
    assert.ok(href);
    assert.match(href!, /^https:\/\/wa\.me\/919876543210\?text=/);
  });
});
