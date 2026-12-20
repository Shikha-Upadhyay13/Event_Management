"use client";

import { useActionState, useMemo, useState } from "react";
import { EventType } from "@prisma/client";
import { createEventAction } from "@/actions/events";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EVENT_TYPE_OPTIONS } from "@/lib/ceremonies";
import { cn } from "@/lib/utils";

export function CreateEventForm() {
  const [state, formAction] = useActionState(createEventAction, null);
  const [eventType, setEventType] = useState<EventType>(EventType.WEDDING);

  const option = useMemo(
    () =>
      EVENT_TYPE_OPTIONS.find((item) => item.id === eventType) ??
      EVENT_TYPE_OPTIONS[0]!,
    [eventType],
  );

  return (
    <form action={formAction} className="w-full space-y-8">
      <div>
        <Label>Event type</Label>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {EVENT_TYPE_OPTIONS.map((item) => {
            const selected = eventType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setEventType(item.id)}
                className={cn(
                  "min-h-[7.5rem] rounded-2xl border px-5 py-4 text-left transition-colors",
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-sm)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]",
                )}
              >
                <p className="text-base font-semibold text-[var(--foreground)]">
                  {item.label}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>
        <input type="hidden" name="eventType" value={eventType} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <Label htmlFor="title">Event title</Label>
          <Input
            id="title"
            name="title"
            required
            key={`title-${eventType}`}
            placeholder={option.defaultTitleHint}
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="coupleNames">{option.peopleLabel}</Label>
          <Input
            id="coupleNames"
            name="coupleNames"
            key={`people-${eventType}`}
            placeholder={option.peoplePlaceholder}
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="city">City (optional)</Label>
          <Input
            id="city"
            name="city"
            placeholder="Delhi"
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="startsOn">{option.dateLabel}</Label>
          <Input
            id="startsOn"
            name="startsOn"
            type="date"
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="endsOn">End date (optional)</Label>
          <Input
            id="endsOn"
            name="endsOn"
            type="date"
            className="mt-1.5 h-11"
          />
          <p className="mt-1 text-xs text-[var(--muted)]">
            For multi-day events. Leave empty for a single day.
          </p>
        </div>
      </div>

      <input type="hidden" name="includeDefaults" value="true" />

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="saveAsDraft"
          value="true"
          className="mt-1 h-4 w-4 accent-[var(--accent)]"
        />
        <span>
          <span className="font-medium text-[var(--foreground)]">
            Save as draft
          </span>
          <span className="block text-[var(--muted)]">
            Keep the guest link closed until you publish.
          </span>
        </span>
      </label>

      <div className="space-y-4 border-t border-[var(--border)] pt-6">
        <p className="text-sm text-[var(--muted)]">{option.segmentsBlurb}</p>
        {state?.error && <FormMessage message={state.error} tone="error" />}
        <SubmitButton size="lg" className="w-full sm:w-auto" pendingLabel="Creating…">
          Create {option.label.toLowerCase()} event
        </SubmitButton>
      </div>
    </form>
  );
}
