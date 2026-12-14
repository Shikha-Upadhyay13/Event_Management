"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { isLocalOnlyUrl } from "@/lib/utils";

export function ShareInviteBar({
  title,
  inviteUrl,
}: {
  title: string;
  inviteUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const localOnly = isLocalOnlyUrl(inviteUrl);
  const waText = encodeURIComponent(
    `You're invited to ${title}. Open the card and reply with your food preference: ${inviteUrl}`,
  );

  return (
    <div className="gc-invite-bar sticky top-16 z-10 mb-6 px-4 py-3.5 lg:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-hover)] uppercase">
            Invite link
          </p>
          <p className="mt-0.5 truncate text-sm font-medium text-[var(--foreground)]">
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
        </div>
      </div>
      {localOnly && (
        <p className="mt-3 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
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
