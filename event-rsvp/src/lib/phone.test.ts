import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  duplicatePhoneCount,
  findPhoneMatch,
  groupDuplicatePhoneResponses,
  isSamePhone,
  normalizePhoneDigits,
} from "./phone";
import { waMeLink } from "./whatsapp";

describe("normalizePhoneDigits", () => {
  it("treats common ways of writing an Indian mobile as one number", () => {
    for (const phone of [
      "9876543210",
      "98765 43210",
      "098765-43210",
      "919876543210",
      "+91 98765 43210",
      "0091 98765 43210",
      "+91 (0) 98765 43210",
    ]) {
      assert.equal(normalizePhoneDigits(phone), "919876543210", phone);
    }
  });

  it("keeps other country codes", () => {
    assert.equal(normalizePhoneDigits("+65 9123 4567"), "6591234567");
    assert.equal(normalizePhoneDigits("+44 7911 123456"), "447911123456");
    assert.equal(normalizePhoneDigits("0044 7911 123456"), "447911123456");
  });

  it("leaves partial numbers alone", () => {
    assert.equal(normalizePhoneDigits("98765"), "98765");
    assert.equal(normalizePhoneDigits("no phone"), "");
  });
});

describe("isSamePhone", () => {
  it("ignores formatting but not different numbers", () => {
    assert.equal(isSamePhone("98765 43210", "+919876543210"), true);
    assert.equal(isSamePhone("9876543210", "9876543211"), false);
    assert.equal(isSamePhone("6591234567", "+65 9123 4567"), false);
  });

  it("never matches blank or digit-free values", () => {
    assert.equal(isSamePhone(null, null), false);
    assert.equal(isSamePhone("", ""), false);
    assert.equal(isSamePhone("-", "+"), false);
  });
});

describe("findPhoneMatch", () => {
  const households = [
    { id: "a", phone: null },
    { id: "b", phone: "+91 98765 43210" },
    { id: "c", phone: "9876543210" },
  ];

  it("prefers identical text, then the same number", () => {
    assert.equal(findPhoneMatch(households, "9876543210")?.id, "c");
    assert.equal(findPhoneMatch(households, "098765 43210")?.id, "b");
  });

  it("returns null without a match", () => {
    assert.equal(findPhoneMatch(households, "9000000000"), null);
    assert.equal(findPhoneMatch(households, " "), null);
  });
});

describe("groupDuplicatePhoneResponses", () => {
  it("groups the same number typed differently and keeps the latest reply", () => {
    const groups = groupDuplicatePhoneResponses([
      {
        id: "old",
        phone: "98765 43210",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
      {
        id: "new",
        phone: "+91 98765 43210",
        updatedAt: "2026-12-20T00:00:00.000Z",
      },
      { id: "other", phone: "9123456780", updatedAt: "2026-12-10T00:00:00.000Z" },
      { id: "blank", phone: null },
    ]);

    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.keepId, "new");
    assert.deepEqual(
      groups[0]!.members.map((member) => member.id),
      ["new", "old"],
    );
    assert.equal(duplicatePhoneCount(groups), 1);
  });

  it("ignores blanks and unique numbers", () => {
    assert.deepEqual(
      groupDuplicatePhoneResponses([
        { id: "a", phone: null },
        { id: "b", phone: "" },
        { id: "c", phone: "9876543210" },
      ]),
      [],
    );
  });
});

describe("waMeLink", () => {
  it("adds the country code to a bare Indian mobile", () => {
    assert.equal(
      waMeLink("Hi", "98765 43210"),
      "https://wa.me/919876543210?text=Hi",
    );
  });
});
