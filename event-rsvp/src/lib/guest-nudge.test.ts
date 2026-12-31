import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildBulkNudgeListText,
  guestNudgeMessage,
  guestWhatsAppNudgeHref,
  joinSegmentLabels,
  responseMatchesAttendanceFilter,
  responseMatchesQuery,
  responsesWithNudgePhone,
  unansweredCeremonyIds,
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

  it("includes the reply-by reminder when present", () => {
    const text = guestNudgeMessage({
      respondentName: "Priya",
      eventTitle: "Ananya & Rohan",
      inviteUrl: "https://gathercount.vercel.app/i/abc",
      replyByLine: "Please reply by 10 Dec 2026.",
    });
    assert.match(text, /Please reply by 10 Dec 2026/);
    assert.match(text, /gathercount\.vercel\.app\/i\/abc/);
  });
});

describe("joinSegmentLabels", () => {
  it("joins one, two and three labels naturally", () => {
    assert.equal(joinSegmentLabels([]), "");
    assert.equal(joinSegmentLabels(["Mehendi"]), "Mehendi");
    assert.equal(joinSegmentLabels(["Mehendi", "Haldi"]), "Mehendi and Haldi");
    assert.equal(
      joinSegmentLabels(["Mehendi", " ", "Haldi", "Sangeet"]),
      "Mehendi, Haldi and Sangeet",
    );
  });
});

describe("guestNudgeMessage missing segments", () => {
  it("names segments the household has not answered", () => {
    const text = guestNudgeMessage({
      respondentName: "Priya",
      eventTitle: "Wedding",
      inviteUrl: "https://example.com/i/x",
      missingSegmentLabels: ["Mehendi", "Haldi"],
    });
    assert.match(text, /We've added Mehendi and Haldi\. Please let us know/);
  });

  it("stays the plain check-in without missing segments", () => {
    const text = guestNudgeMessage({
      respondentName: "Priya",
      eventTitle: "Wedding",
      missingSegmentLabels: [],
    });
    assert.doesNotMatch(text, /We've added/);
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

  it("scopes the status to one segment when a ceremony is chosen", () => {
    const scoped = [
      { ceremonyId: "sangeet", attending: "MAYBE" },
      { ceremonyId: "wedding", attending: "YES" },
    ];
    assert.equal(
      responseMatchesAttendanceFilter(scoped, "MAYBE", "sangeet"),
      true,
    );
    assert.equal(
      responseMatchesAttendanceFilter(scoped, "MAYBE", "wedding"),
      false,
    );
    assert.equal(
      responseMatchesAttendanceFilter(scoped, "YES", "wedding"),
      true,
    );
    assert.equal(responseMatchesAttendanceFilter(scoped, "ALL", "wedding"), true);
  });

  it("finds households with no answer for a segment added later", () => {
    const answered = [
      { ceremonyId: "sangeet", attending: "YES" },
      { ceremonyId: "wedding", attending: "NO" },
    ];
    const ids = ["mehendi", "sangeet", "wedding"];
    assert.equal(
      responseMatchesAttendanceFilter(answered, "NONE", null, ids),
      true,
    );
    assert.equal(
      responseMatchesAttendanceFilter(answered, "NONE", "mehendi", ids),
      true,
    );
    assert.equal(
      responseMatchesAttendanceFilter(answered, "NONE", "sangeet", ids),
      false,
    );
    assert.equal(
      responseMatchesAttendanceFilter(answered, "NONE", null, [
        "sangeet",
        "wedding",
      ]),
      false,
    );
  });
});

describe("unansweredCeremonyIds", () => {
  it("keeps segment order and skips answered ones", () => {
    assert.deepEqual(
      unansweredCeremonyIds([{ ceremonyId: "b" }], ["a", "b", "c"]),
      ["a", "c"],
    );
    assert.deepEqual(unansweredCeremonyIds([], []), []);
  });
});

describe("responseMatchesQuery", () => {
  const response = {
    respondentName: "Priya Sharma",
    phone: "+91 98765 43210",
  };

  it("matches empty query", () => {
    assert.equal(responseMatchesQuery(response, "  "), true);
  });

  it("matches name case-insensitively", () => {
    assert.equal(responseMatchesQuery(response, "priya"), true);
    assert.equal(responseMatchesQuery(response, "SHARMA"), true);
    assert.equal(responseMatchesQuery(response, "Aman"), false);
  });

  it("matches phone digits ignoring formatting", () => {
    assert.equal(responseMatchesQuery(response, "98765"), true);
    assert.equal(responseMatchesQuery(response, "91 98765"), true);
    assert.equal(responseMatchesQuery(response, "11111"), false);
  });

  it("matches a bare stored mobile against a +91 search", () => {
    assert.equal(
      responseMatchesQuery(
        { respondentName: "Priya Sharma", phone: "9876543210" },
        "+91 98765 43210",
      ),
      true,
    );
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

  it("includes the reply-by reminder when present", () => {
    const text = buildBulkNudgeListText({
      eventTitle: "Ananya & Rohan",
      inviteUrl: "https://gathercount.vercel.app/i/abc",
      filterLabel: "Maybe",
      replyByLine: "Please reply by 10 Dec 2026.",
      responses: [{ respondentName: "Priya", phone: "+919876543210" }],
    });
    assert.match(text, /Please reply by 10 Dec 2026/);
  });

  it("notes missing segments per household", () => {
    const text = buildBulkNudgeListText({
      eventTitle: "Ananya & Rohan",
      filterLabel: "No answer",
      responses: [
        {
          respondentName: "Priya",
          phone: "+919876543210",
          missingSegmentLabels: ["Mehendi"],
        },
        { respondentName: "Aman", phone: "+919812345678" },
      ],
    });
    assert.match(text, /- Priya · \+919876543210 · no answer for Mehendi/);
    assert.match(text, /- Aman · \+919812345678$/m);
  });
});
