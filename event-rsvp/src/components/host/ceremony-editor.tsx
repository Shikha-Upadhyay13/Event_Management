"use client";

import { useState } from "react";
import { updateCeremonyAction } from "@/actions/events";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";

type Ceremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  hostNotes: string | null;
};

function toLocalInput(value: Date | string | null) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CeremonyEditor({
  eventId,
  ceremonies,
}: {
  eventId: string;
  ceremonies: Ceremony[];
}) {
  const [messages, setMessages] = useState<Record<string, string | null>>({});

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">
        Set venues and times here. The Timeline tab turns this into a run-of-day
        sheet with headcounts.
      </p>
      {ceremonies.map((ceremony) => (
        <form
          key={ceremony.id}
          className="gc-panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
          action={async (formData) => {
            try {
              const result = await updateCeremonyAction(formData);
              setMessages((prev) => ({
                ...prev,
                [ceremony.id]:
                  result && "error" in result && result.error
                    ? result.error
                    : "Saved",
              }));
            } catch {
              setMessages((prev) => ({
                ...prev,
                [ceremony.id]: "Save failed. Try again.",
              }));
            }
          }}
        >
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="ceremonyId" value={ceremony.id} />
          <div>
            <Label>Label</Label>
            <Input
              name="label"
              defaultValue={ceremony.label}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Venue</Label>
            <Input
              name="venue"
              defaultValue={ceremony.venue ?? ""}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Starts at</Label>
            <Input
              name="startsAt"
              type="datetime-local"
              defaultValue={toLocalInput(ceremony.startsAt)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Ends at</Label>
            <Input
              name="endsAt"
              type="datetime-local"
              defaultValue={toLocalInput(ceremony.endsAt)}
              className="mt-1.5"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <Label htmlFor={`notes-${ceremony.id}`}>Host notes</Label>
            <Textarea
              id={`notes-${ceremony.id}`}
              name="hostNotes"
              defaultValue={ceremony.hostNotes ?? ""}
              placeholder="Cue music, vendor call time, family brief…"
              className="mt-1.5 min-h-[4.5rem]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <SubmitButton size="sm" variant="outline" pendingLabel="Saving…">
              Save {ceremony.label}
            </SubmitButton>
            <FormMessage
              message={messages[ceremony.id] ?? null}
              tone={
                messages[ceremony.id] && messages[ceremony.id] !== "Saved"
                  ? "error"
                  : "success"
              }
            />
          </div>
        </form>
      ))}
    </div>
  );
}
