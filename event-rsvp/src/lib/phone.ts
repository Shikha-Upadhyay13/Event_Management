/**
 * Digits with country code, e.g. "98765 43210", "098765 43210" and
 * "+91 98765 43210" all become "919876543210". Indian mobiles without a
 * country code get 91; numbers written with + or 00 keep their own code.
 * Anything else (including partial numbers) is returned as plain digits.
 */
export function normalizePhoneDigits(phone: string): string {
  const international = phone.trim().startsWith("+");
  const digits = phone.replace(/\D/g, "");

  if (/^910[6-9]\d{9}$/.test(digits)) return `91${digits.slice(3)}`;
  if (international) return digits;
  if (/^00\d{10,}$/.test(digits)) return digits.slice(2);
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  return digits;
}

export function isSamePhone(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  const left = a?.trim() ?? "";
  const right = b?.trim() ?? "";
  if (!left || !right) return false;
  if (left === right) return true;
  const digits = normalizePhoneDigits(left);
  return digits !== "" && digits === normalizePhoneDigits(right);
}

/** Find a household by phone: identical text wins, then the same number. */
export function findPhoneMatch<T extends { phone: string | null }>(
  candidates: T[],
  phone: string | null | undefined,
): T | null {
  const cleaned = phone?.trim();
  if (!cleaned) return null;
  return (
    candidates.find((candidate) => candidate.phone === cleaned) ??
    candidates.find((candidate) => isSamePhone(candidate.phone, cleaned)) ??
    null
  );
}
