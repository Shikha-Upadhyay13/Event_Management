"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ShareInviteBar({
  title,
  inviteUrl,
}: {
  title: string;
  inviteUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const waText = encodeURIComponent(
    `You're invited to ${title}. Open the card and reply with your food preference: ${inviteUrl}`,
  );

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
            onClick={async () => {
              await navigator.clipboard.writeText(inviteUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button asChild size="sm">
            <a
              href={`https://wa.me/?text=${waText}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
