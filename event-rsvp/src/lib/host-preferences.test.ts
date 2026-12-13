import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultHostPreferences,
  mergeHostPreferences,
  parseHostPreferences,
} from "./host-preferences";

describe("parseHostPreferences", () => {
  it("fills defaults for partial objects", () => {
    const parsed = parseHostPreferences({
      emailDigestReplies: false,
      digestPhone: "+9198",
    });
    assert.equal(parsed.emailDigestReplies, false);
    assert.equal(parsed.assistantTips, true);
    assert.equal(parsed.digestPhone, "+9198");
  });
});

describe("mergeHostPreferences", () => {
  it("uses local when account is empty", () => {
    const local = {
      ...defaultHostPreferences,
      emailDigestReplies: false,
      digestPhone: "+9111",
    };
    assert.deepEqual(mergeHostPreferences(null, local), local);
  });

  it("prefers account phone when set", () => {
    const merged = mergeHostPreferences(
      { ...defaultHostPreferences, digestPhone: "+9222" },
      { ...defaultHostPreferences, digestPhone: "+9111" },
    );
    assert.equal(merged.digestPhone, "+9222");
  });
});
