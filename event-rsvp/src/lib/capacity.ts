/** Upper bound for a venue capacity a host can enter. */
export const CAPACITY_CEILING = 20_000;

/** Share of capacity at which a segment is flagged as nearly full. */
export const NEAR_FULL_RATIO = 0.9;

export type CapacityState =
  /** No capacity set. */
  | "none"
  /** Comfortably under capacity, even with every maybe. */
  | "ok"
  /** Confirmed is at or above 90% of capacity (but not over). */
  | "near"
  /** Confirmed plus maybes would exceed capacity. */
  | "maybe_over"
  /** Confirmed alone exceeds capacity. */
  | "over";

export type CapacityStatus = {
  state: CapacityState;
  capacity: number | null;
  /** Seats left after confirmed guests; negative when over. */
  remaining: number | null;
  /** Short badge text, e.g. "120 / 150 seats", or null with no capacity. */
  label: string | null;
  /** Longer explanation for warnings, or null when nothing needs attention. */
  warning: string | null;
};

export function normalizeCapacity(
  value: number | null | undefined,
): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    return null;
  }
  return Math.min(value, CAPACITY_CEILING);
}

export function capacityStatus(
  capacityInput: number | null | undefined,
  confirmed: number,
  maybe: number,
): CapacityStatus {
  const capacity = normalizeCapacity(capacityInput);
  if (capacity === null) {
    return {
      state: "none",
      capacity: null,
      remaining: null,
      label: null,
      warning: null,
    };
  }

  const remaining = capacity - confirmed;
  const label = `${confirmed} / ${capacity} seats`;

  if (confirmed > capacity) {
    return {
      state: "over",
      capacity,
      remaining,
      label,
      warning: `Over capacity by ${confirmed - capacity} (${confirmed} confirmed, venue holds ${capacity}).`,
    };
  }
  if (confirmed + maybe > capacity) {
    return {
      state: "maybe_over",
      capacity,
      remaining,
      label,
      warning: `Full if every maybe says yes: ${confirmed} confirmed + ${maybe} maybe vs ${capacity} seats.`,
    };
  }
  if (confirmed >= capacity * NEAR_FULL_RATIO) {
    return {
      state: "near",
      capacity,
      remaining,
      label,
      warning: `Nearly full: ${remaining} seat${remaining === 1 ? "" : "s"} left.`,
    };
  }
  return { state: "ok", capacity, remaining, label, warning: null };
}

/**
 * Parse the host's optional capacity field. Empty means no capacity (null);
 * otherwise a whole number from 1 to the ceiling.
 */
export function parseCapacityInput(
  value: string | null | undefined,
): { ok: true; value: number | null } | { ok: false; error: string } {
  const trimmed = value?.trim();
  if (!trimmed) return { ok: true, value: null };
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n < 1 || n > CAPACITY_CEILING) {
    return {
      ok: false,
      error: `Capacity must be a whole number from 1 to ${CAPACITY_CEILING}.`,
    };
  }
  return { ok: true, value: n };
}
