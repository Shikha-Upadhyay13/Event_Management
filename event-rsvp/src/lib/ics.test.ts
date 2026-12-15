import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildInviteIcs } from "./ics";

describe("buildInviteIcs", () => {
  it("returns null when no timed events", () => {
    assert.equal(
      buildInviteIcs({
        events: [
          {
            uid: "1",
            summary: "Haldi",
            startsAt: "not-a-date",
          },
        ],
      }),
      null,
    );
  });

  it("builds a VCALENDAR with escaped summary and default end", () => {
    const ics = buildInviteIcs({
      events: [
        {
          uid: "haldi-1@gathercount",
          summary: "Haldi, Ananya & Rohan",
          startsAt: "2026-12-14T04:30:00.000Z",
          location: "Delhi; Lawn",
          description: "Line one\nLine two",
        },
      ],
    });
    assert.ok(ics);
    assert.match(ics!, /BEGIN:VCALENDAR/);
    assert.match(ics!, /DTSTART:20261214T043000Z/);
    assert.match(ics!, /DTEND:20261214T063000Z/);
    assert.match(ics!, /SUMMARY:Haldi\\, Ananya & Rohan/);
    assert.match(ics!, /LOCATION:Delhi\\; Lawn/);
    assert.match(ics!, /DESCRIPTION:Line one\\nLine two/);
    assert.match(ics!, /END:VCALENDAR/);
  });
});
