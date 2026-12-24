/**
 * Bump this value (or set AUTH_SESSION_EPOCH) to invalidate every existing
 * host login cookie. Tokens issued before the current epoch are rejected.
 */
export const DEFAULT_SESSION_EPOCH = "2026-12-24-password-login";

export function currentSessionEpoch(): string {
  const fromEnv = process.env.AUTH_SESSION_EPOCH?.trim();
  return fromEnv || DEFAULT_SESSION_EPOCH;
}

export function tokenHasCurrentEpoch(token: {
  sessionEpoch?: unknown;
}): boolean {
  return token.sessionEpoch === currentSessionEpoch();
}
