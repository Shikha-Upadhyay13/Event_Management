"use client";

import { useState, useTransition } from "react";
import {
  addCeremonyAction,
  deleteCeremonyAction,
  reorderCeremonyAction,
  updateCeremonyAction,
} from "@/actions/events";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { CEREMONY_LABELS } from "@/lib/ceremonies";

type Ceremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  hostNotes: string | null;
  capacity?: number | null;
  sortOrder: number;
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
  const [listMessage, setListMessage] = useState<string | null>(null);
  const [listTone, setListTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();
  const ordered = [...ceremonies].sort((a, b) => a.sortOrder - b.sortOrder);

  function runListAction(
    action: (formData: FormData) => Promise<{ error?: string; ok?: boolean }>,
    formData: FormData,
    successMessage: string,
  ) {
    setListMessage(null);
    startTransition(async () => {
      const result = await action(formData);
      if (result?.error) {
        setListTone("error");
        setListMessage(result.error);
        return;
      }
      setListTone("success");
      setListMessage(successMessage);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Segments
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Add, reorder, or remove rituals and sessions. Timeline and guest
            RSVP follow this list.
          </p>
        </div>
        <FormMessage message={listMessage} tone={listTone} />
      </div>

      <form
        className="gc-panel grid gap-3 p-4 sm:grid-cols-[1fr_10rem_auto]"
        action={(formData) =>
          runListAction(addCeremonyAction, formData, "Segment added")
        }
      >
        <input type="hidden" name="eventId" value={eventId} />
        <div>
          <Label htmlFor="new-label">Add segment</Label>
          <Input
            id="new-label"
            name="label"
            required
            placeholder="Cocktail hour"
            className="mt-1.5"
            disabled={pending}
          />
        </div>
        <div>
          <Label htmlFor="new-type">Type</Label>
          <select
            id="new-type"
            name="type"
            defaultValue="CUSTOM"
            disabled={pending}
            className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
          >
            {Object.entries(CEREMONY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <SubmitButton size="sm" pendingLabel="Adding…" disabled={pending}>
            Add
          </SubmitButton>
        </div>
      </form>

      <div className="space-y-4">
        {ordered.map((ceremony, index) => (
          <div key={ceremony.id} className="gc-panel space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-[var(--foreground)]">
                {index + 1}. {ceremony.label}
              </p>
              <div className="flex flex-wrap gap-2">
                <form
                  action={(formData) =>
                    runListAction(
                      reorderCeremonyAction,
                      formData,
                      "Moved up",
                    )
                  }
                >
                  <input type="hidden" name="eventId" value={eventId} />
                  <input type="hidden" name="ceremonyId" value={ceremony.id} />
                  <input type="hidden" name="direction" value="up" />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={pending || index === 0}
                  >
                    Up
                  </Button>
                </form>
                <form
                  action={(formData) =>
                    runListAction(
                      reorderCeremonyAction,
                      formData,
                      "Moved down",
                    )
                  }
                >
                  <input type="hidden" name="eventId" value={eventId} />
                  <input type="hidden" name="ceremonyId" value={ceremony.id} />
                  <input type="hidden" name="direction" value="down" />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={pending || index === ordered.length - 1}
                  >
                    Down
                  </Button>
                </form>
                <form
                  action={(formData) =>
                    runListAction(
                      deleteCeremonyAction,
                      formData,
                      "Segment removed",
                    )
                  }
                >
                  <input type="hidden" name="eventId" value={eventId} />
                  <input type="hidden" name="ceremonyId" value={ceremony.id} />
                  <Button
                    type="submit"
                    size="sm"
                    variant="danger"
                    disabled={pending || ordered.length <= 1}
                    title={
                      ordered.length <= 1
                        ? "Keep at least one segment"
                        : "Remove segment"
                    }
                  >
                    Remove
                  </Button>
                </form>
              </div>
            </div>

            <form
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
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
              <div>
                <Label htmlFor={`capacity-${ceremony.id}`}>
                  Venue capacity
                </Label>
                <Input
                  id={`capacity-${ceremony.id}`}
                  name="capacity"
                  type="number"
                  min={1}
                  max={20000}
                  step={1}
                  inputMode="numeric"
                  defaultValue={ceremony.capacity ?? ""}
                  placeholder="Seats (optional)"
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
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
          </div>
        ))}
      </div>
    </div>
  );
}
