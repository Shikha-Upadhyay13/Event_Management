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
    <form action={formAction} className="space-y-6">
      <div>
        <Label>Event type</Label>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {EVENT_TYPE_OPTIONS.map((item) => {
            const selected = eventType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setEventType(item.id)}
                className={cn(
                  "rounded-2xl border px-4 py-3 text-left transition-colors",
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-sm)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]",
                )}
              >
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>
        <input type="hidden" name="eventType" value={eventType} />
      </div>

      <div>
        <Label htmlFor="title">Event title</Label>
        <Input
          id="title"
          name="title"
          required
          key={`title-${eventType}`}
          placeholder={option.defaultTitleHint}
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="coupleNames">{option.peopleLabel}</Label>
        <Input
          id="coupleNames"
          name="coupleNames"
          key={`people-${eventType}`}
          placeholder={option.peoplePlaceholder}
          className="mt-1.5"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="city">City (optional)</Label>
          <Input id="city" name="city" placeholder="Delhi" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="startsOn">{option.dateLabel}</Label>
          <Input id="startsOn" name="startsOn" type="date" className="mt-1.5" />
        </div>
      </div>
      <input type="hidden" name="includeDefaults" value="true" />
      <p className="text-sm text-[var(--muted)]">{option.segmentsBlurb}</p>
      {state?.error && <FormMessage message={state.error} tone="error" />}
      <SubmitButton size="lg" pendingLabel="Creating…">
        Create {option.label.toLowerCase()} event
      </SubmitButton>
    </form>
  );
}
