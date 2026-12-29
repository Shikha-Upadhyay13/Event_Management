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

/** Grouping key for a household phone. Blank and digit-free values stay out. */
export function phoneMatchKey(phone: string | null | undefined): string | null {
  const cleaned = phone?.trim() ?? "";
  if (!cleaned) return null;
  const digits = normalizePhoneDigits(cleaned);
  return digits ? `d:${digits}` : `t:${cleaned}`;
}

export type DuplicatePhoneGroup<T> = {
  key: string;
  keepId: string;
  members: T[];
};

/**
 * Households that share a phone number, even if it was typed differently.
 * The most recently updated reply is suggested as the one to keep.
 */
export function groupDuplicatePhoneResponses<
  T extends {
    id: string;
    phone: string | null;
    updatedAt?: Date | string | null;
  },
>(responses: T[]): DuplicatePhoneGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const response of responses) {
    const key = phoneMatchKey(response.phone);
    if (!key) continue;
    const list = groups.get(key);
    if (list) list.push(response);
    else groups.set(key, [response]);
  }

  return [...groups.entries()]
    .filter(([, members]) => members.length > 1)
    .map(([key, members]) => {
      const sorted = [...members].sort(
        (a, b) => updatedMs(b.updatedAt) - updatedMs(a.updatedAt),
      );
      return { key, keepId: sorted[0]!.id, members: sorted };
    })
    .sort((a, b) => a.members[0]!.id.localeCompare(b.members[0]!.id));
}

export function duplicatePhoneCount<T>(groups: DuplicatePhoneGroup<T>[]): number {
  return groups.reduce((sum, group) => sum + group.members.length - 1, 0);
}

function updatedMs(value: Date | string | null | undefined): number {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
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
