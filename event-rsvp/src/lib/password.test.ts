import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hashPassword,
  normalizeUsername,
  timingSafeEqualString,
  validatePassword,
  validateUsername,
  verifyPassword,
} from "./password";

describe("password hashing", () => {
  it("verifies a matching password and rejects a wrong one", async () => {
    const stored = await hashPassword("correct-horse");
    assert.match(stored, /^scrypt\$/);
    assert.equal(await verifyPassword("correct-horse", stored), true);
    assert.equal(await verifyPassword("wrong-password", stored), false);
    assert.equal(await verifyPassword("correct-horse", null), false);
  });
});

describe("username and password rules", () => {
  it("normalizes and validates usernames", () => {
    assert.equal(normalizeUsername("  Priya.Host "), "priya.host");
    assert.equal(validateUsername("priya.host"), null);
    assert.match(validateUsername("ab") ?? "", /3 to 32/);
    assert.match(validateUsername("Priya Host") ?? "", /letters, numbers/);
  });

  it("requires a minimum password length", () => {
    assert.equal(validatePassword("longenough"), null);
    assert.match(validatePassword("short") ?? "", /at least 8/);
  });
});

describe("timingSafeEqualString", () => {
  it("matches equal strings and rejects different ones", () => {
    assert.equal(timingSafeEqualString("secret", "secret"), true);
    assert.equal(timingSafeEqualString("secret", "other!"), false);
  });
});
