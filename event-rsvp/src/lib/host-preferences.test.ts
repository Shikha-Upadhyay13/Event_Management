import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultHostPreferences,
  mergeHostPreferences,
  parseHostPreferences,
  preferencesHaveTheme,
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
    assert.equal(parsed.theme, defaultHostPreferences.theme);
  });
});

describe("preferencesHaveTheme", () => {
  it("is false when theme key is missing", () => {
    assert.equal(preferencesHaveTheme({ emailDigestReplies: true }), false);
  });

  it("is true for a valid theme", () => {
    assert.equal(preferencesHaveTheme({ theme: "dark" }), true);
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

  it("keeps local theme until the account has one", () => {
    const merged = mergeHostPreferences(
      { ...defaultHostPreferences, theme: "light" },
      { ...defaultHostPreferences, theme: "dark" },
      { accountHasTheme: false },
    );
    assert.equal(merged.theme, "dark");
  });

  it("uses account theme when present", () => {
    const merged = mergeHostPreferences(
      { ...defaultHostPreferences, theme: "dark" },
      { ...defaultHostPreferences, theme: "light" },
      { accountHasTheme: true },
    );
    assert.equal(merged.theme, "dark");
  });
});
