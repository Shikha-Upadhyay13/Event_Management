"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildInviteIcs,
  ceremoniesToIcsEvents,
  downloadIcsFile,
  type CeremonyCalendarInput,
} from "@/lib/ics";
import { isLocalOnlyUrl } from "@/lib/utils";

function safeInviteIcs(
  title: string,
  ceremonies: CeremonyCalendarInput[],
): string | null {
  try {
    return buildInviteIcs({
      events: ceremoniesToIcsEvents({
        eventTitle: title,
        ceremonies,
        descriptionPrefix: `Host calendar for ${title}.`,
      }),
    });
  } catch {
    return null;
  }
}

export function ShareInviteBar({
  title,
  inviteUrl,
  ceremonies = [],
}: {
  title: string;
  inviteUrl: string;
  ceremonies?: CeremonyCalendarInput[];
}) {
  const [copied, setCopied] = useState(false);
  const localOnly = isLocalOnlyUrl(inviteUrl);
  const waText = encodeURIComponent(
    `You're invited to ${title}. Open the card and reply with your food preference: ${inviteUrl}`,
  );
  const hasCalendar = ceremonies.some((ceremony) => Boolean(ceremony.startsAt));

  return (
    <div className="gc-panel sticky top-16 z-10 -mx-4 mb-6 px-4 py-3 lg:mx-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Invite link
          </p>
          <p className="truncate text-sm font-medium text-[var(--foreground)]">
            {inviteUrl}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={localOnly}
            title={
              localOnly
                ? "Localhost links only work on this computer"
                : "Copy invite link"
            }
            onClick={async () => {
              await navigator.clipboard.writeText(inviteUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button asChild size="sm" disabled={localOnly}>
            <a
              href={localOnly ? undefined : `https://wa.me/?text=${waText}`}
              target="_blank"
              rel="noreferrer"
              aria-disabled={localOnly}
              className={localOnly ? "pointer-events-none opacity-50" : undefined}
            >
              WhatsApp
            </a>
          </Button>
          {hasCalendar ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const ics = safeInviteIcs(title, ceremonies);
                if (!ics) return;
                const safe = title.replace(/[^\w\-]+/g, "_") || "event";
                downloadIcsFile(`${safe}_calendar`, ics);
              }}
            >
              Calendar
            </Button>
          ) : null}
        </div>
      </div>
      {localOnly && (
        <p className="mt-3 rounded-md bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
          This link uses <strong>localhost</strong>, so it only opens on your
          computer. For friends on the same Wi‑Fi, open GatherCount at your
          network address (shown in the terminal as Network) and copy again —
          or deploy to Vercel and set{" "}
          <code className="rounded bg-white/70 px-1">NEXT_PUBLIC_APP_URL</code>{" "}
          to the public site URL.
        </p>
      )}
    </div>
  );
}
