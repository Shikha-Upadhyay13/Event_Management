import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildBulkNudgeListText,
  guestNudgeMessage,
  guestWhatsAppNudgeHref,
  responseMatchesAttendanceFilter,
  responsesWithNudgePhone,
} from "./guest-nudge";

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

describe("responseMatchesAttendanceFilter", () => {
  const attendances = [
    { attending: "YES" },
    { attending: "MAYBE" },
  ];

  it("matches ALL always", () => {
    assert.equal(responseMatchesAttendanceFilter(attendances, "ALL"), true);
    assert.equal(responseMatchesAttendanceFilter([], "ALL"), true);
  });

  it("matches when any ceremony has the status", () => {
    assert.equal(responseMatchesAttendanceFilter(attendances, "MAYBE"), true);
    assert.equal(responseMatchesAttendanceFilter(attendances, "YES"), true);
    assert.equal(responseMatchesAttendanceFilter(attendances, "NO"), false);
  });
});

describe("responsesWithNudgePhone", () => {
  it("keeps only usable phones", () => {
    const kept = responsesWithNudgePhone([
      { phone: "+91 98765 43210" },
      { phone: null },
      { phone: "123" },
    ]);
    assert.equal(kept.length, 1);
    assert.equal(kept[0]!.phone, "+91 98765 43210");
  });
});

describe("buildBulkNudgeListText", () => {
  it("lists filtered contacts and invite", () => {
    const text = buildBulkNudgeListText({
      eventTitle: "Ananya & Rohan",
      inviteUrl: "https://gathercount.vercel.app/i/abc",
      filterLabel: "Maybe",
      responses: [
        { respondentName: "Priya", phone: "+919876543210" },
        { respondentName: "Aman", phone: null },
      ],
    });
    assert.match(text, /Check-in list — Ananya & Rohan/);
    assert.match(text, /Filter: Maybe/);
    assert.match(text, /Invite: https:\/\/gathercount\.vercel\.app\/i\/abc/);
    assert.match(text, /Priya · \+919876543210/);
    assert.match(text, /Aman · no phone/);
  });
});
