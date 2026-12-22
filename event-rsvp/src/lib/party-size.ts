/** Hard ceiling shared with the RSVP validation schemas. */
export const PARTY_SIZE_CEILING = 30;

/** Effective household cap: the host's limit, never above the ceiling. */
export function effectiveMaxPartySize(
  maxPartySize: number | null | undefined,
): number {
  if (
    typeof maxPartySize !== "number" ||
    !Number.isInteger(maxPartySize) ||
    maxPartySize < 1
  ) {
    return PARTY_SIZE_CEILING;
  }
  return Math.min(maxPartySize, PARTY_SIZE_CEILING);
}

/** Error message when a guest household exceeds the host's cap, else null. */
export function validatePartySize(
  partySize: number,
  maxPartySize: number | null | undefined,
): string | null {
  const max = effectiveMaxPartySize(maxPartySize);
  if (partySize > max) {
    return max === 1
      ? "This invite is for one guest per reply."
      : `Households can have up to ${max} people on this invite. Contact the hosts if you need more.`;
  }
  return null;
}

/**
 * Parse the host's optional limit field. Empty means no limit (null);
 * anything else must be a whole number from 1 to the ceiling.
 */
export function parseMaxPartySize(
  value: string | null | undefined,
): { ok: true; value: number | null } | { ok: false; error: string } {
  const trimmed = value?.trim();
  if (!trimmed) return { ok: true, value: null };
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n < 1 || n > PARTY_SIZE_CEILING) {
    return {
      ok: false,
      error: `Household limit must be a whole number from 1 to ${PARTY_SIZE_CEILING}.`,
    };
  }
  return { ok: true, value: n };
}
