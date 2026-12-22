"use client";

import { useState, useTransition } from "react";
import {
  generatePosterAction,
  rotateInviteTokenAction,
  updateInviteAction,
} from "@/actions/invites";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { POSTER_THEMES } from "@/lib/ceremonies";
import {
  buildInviteIcs,
  ceremoniesToIcsEvents,
  downloadIcsFile,
  type CeremonyCalendarInput,
} from "@/lib/ics";

export function InviteEditor({
  eventId,
  message,
  posterTheme,
  isActive,
  replyBy = "",
  maxPartySize = null,
  title,
  inviteUrl,
  posterAiEnabled,
  hasAiPoster,
  ceremonies = [],
}: {
  eventId: string;
  message: string;
  posterTheme: string;
  isActive: boolean;
  /** `yyyy-mm-dd` for the date input, or empty. */
  replyBy?: string;
  /** Host cap on people per household reply, or null for no limit. */
  maxPartySize?: number | null;
  title: string;
  inviteUrl: string;
  posterAiEnabled: boolean;
  hasAiPoster: boolean;
  ceremonies?: CeremonyCalendarInput[];
}) {
  const [copied, setCopied] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [rotateMessage, setRotateMessage] = useState<string | null>(null);
  const [posterMessage, setPosterMessage] = useState<string | null>(null);
  const [posterTone, setPosterTone] = useState<"success" | "error">("success");
  const [pendingPoster, startPoster] = useTransition();
  const waText = encodeURIComponent(
    `You're invited to ${title}. Open the card and reply with your food preference: ${inviteUrl}`,
  );
  const hasCalendar = ceremonies.some((ceremony) => Boolean(ceremony.startsAt));

  return (
    <div className="space-y-6">
      <div className="gc-panel bg-[var(--accent-soft)] p-4">
        <p className="text-sm text-[var(--muted)]">Public invite link</p>
        <p className="mt-1 break-all text-sm font-medium text-[var(--foreground)]">
          {inviteUrl}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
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
              Share on WhatsApp
            </a>
          </Button>
          {hasCalendar ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                try {
                  const ics = buildInviteIcs({
                    events: ceremoniesToIcsEvents({
                      eventTitle: title,
                      ceremonies,
                      descriptionPrefix: `Host calendar for ${title}.`,
                    }),
                  });
                  if (!ics) return;
                  const safe = title.replace(/[^\w\-]+/g, "_") || "event";
                  downloadIcsFile(`${safe}_calendar`, ics);
                } catch {
                  /* ignore malformed ceremony dates */
                }
              }}
            >
              Download calendar
            </Button>
          ) : (
            <p className="w-full text-xs text-[var(--muted)]">
              Set segment start times to download a host calendar.
            </p>
          )}
        </div>
      </div>

      <form
        className="space-y-4"
        action={async (formData) => {
          try {
            const result = await updateInviteAction(formData);
            setSaveMessage(
              result && "error" in result && result.error
                ? result.error
                : "Invite saved",
            );
          } catch {
            setSaveMessage("Save failed. Try again.");
          }
        }}
      >
        <input type="hidden" name="eventId" value={eventId} />
        <div>
          <Label htmlFor="message">Invite message</Label>
          <Textarea
            id="message"
            name="message"
            defaultValue={message}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="posterTheme">Poster theme</Label>
          <select
            id="posterTheme"
            name="posterTheme"
            defaultValue={posterTheme}
            className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] hover:border-[var(--border-strong)]"
          >
            {POSTER_THEMES.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="isActive">Reply status</Label>
          <select
            id="isActive"
            name="isActive"
            defaultValue={isActive ? "true" : "false"}
            className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] hover:border-[var(--border-strong)]"
          >
            <option value="true">Accepting replies</option>
            <option value="false">Closed</option>
          </select>
        </div>
        <div>
          <Label htmlFor="replyBy">Reply by (optional)</Label>
          <Input
            id="replyBy"
            name="replyBy"
            type="date"
            defaultValue={replyBy}
            className="mt-1.5 h-10"
          />
          <p className="mt-1 text-xs text-[var(--muted)]">
            Replies close automatically at the end of this day (IST). Hosts
            can still edit households afterwards.
          </p>
        </div>
        <div>
          <Label htmlFor="maxPartySize">Max people per household (optional)</Label>
          <Input
            id="maxPartySize"
            name="maxPartySize"
            type="number"
            min={1}
            max={30}
            step={1}
            inputMode="numeric"
            defaultValue={maxPartySize ?? ""}
            placeholder="No limit"
            className="mt-1.5 h-10"
          />
          <p className="mt-1 text-xs text-[var(--muted)]">
            Guests cannot claim more people than this on one reply. Leave
            blank for no limit (up to 30). Hosts can still set any size when
            editing households.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton pendingLabel="Saving…">Save invite</SubmitButton>
          <FormMessage
            message={saveMessage}
            tone={
              saveMessage && saveMessage !== "Invite saved" ? "error" : "success"
            }
          />
        </div>
      </form>

      <div className="gc-panel space-y-3 p-4">
        <div>
          <p className="font-medium">AI poster</p>
          <p className="text-sm text-[var(--muted)]">
            {hasAiPoster
              ? "Using a Gemini-generated poster for the invite card."
              : "Uses the designed template until you generate one with Gemini."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={!posterAiEnabled || pendingPoster}
            onClick={() => {
              setPosterMessage(null);
              startPoster(async () => {
                const result = await generatePosterAction(eventId);
                if (result.error) {
                  setPosterTone("error");
                  setPosterMessage(result.error);
                  return;
                }
                setPosterTone("success");
                setPosterMessage("Poster generated. Preview refreshed.");
              });
            }}
          >
            {pendingPoster
              ? "Generating…"
              : hasAiPoster
                ? "Regenerate with Gemini"
                : "Generate with Gemini"}
          </Button>
          <FormMessage message={posterMessage} tone={posterTone} />
        </div>
      </div>

      <form
        action={async () => {
          await rotateInviteTokenAction(eventId);
          setRotateMessage("New link created. Old link no longer works.");
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton variant="outline" pendingLabel="Rotating…">
            Rotate link (old link stops working)
          </SubmitButton>
          <FormMessage message={rotateMessage} />
        </div>
      </form>
    </div>
  );
}
