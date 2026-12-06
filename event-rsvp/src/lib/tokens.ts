import { randomBytes } from "crypto";

/** Cryptographically random public invite token (URL-safe). */
export function createPublicToken(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}
