const COPY_SUFFIX = " (copy)";
const MAX_TITLE_LENGTH = 120;

/**
 * Title for a duplicated event: "Name" -> "Name (copy)". Titles that already
 * end in "(copy)" or "(copy N)" are bumped instead of stacking suffixes.
 */
export function duplicateEventTitle(title: string): string {
  const trimmed = title.trim();
  const match = trimmed.match(/^(.*?)\s*\(copy(?:\s+(\d+))?\)$/i);
  if (match) {
    const base = (match[1] ?? "").trim();
    const next = match[2] ? Number(match[2]) + 1 : 2;
    return clamp(base, ` (copy ${next})`);
  }
  return clamp(trimmed, COPY_SUFFIX);
}

function clamp(base: string, suffix: string): string {
  const room = MAX_TITLE_LENGTH - suffix.length;
  const head = base.length > room ? base.slice(0, room).trimEnd() : base;
  return `${head}${suffix}`;
}
