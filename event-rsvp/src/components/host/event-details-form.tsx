"use client";

import { useActionState, useMemo } from "react";
import type { EventType } from "@prisma/client";
import { updateEventDetailsAction } from "@/actions/events";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { EVENT_TYPE_OPTIONS } from "@/lib/ceremonies";
import { formatEventDateRange } from "@/lib/event-dates";

function toDateInput(value: Date | string | null) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function EventDetailsForm({
  eventId,
  eventType,
  title,
  coupleNames,
  city,
  startsOn,
  endsOn = null,
  editable,
}: {
  eventId: string;
  eventType: EventType;
  title: string;
  coupleNames: string | null;
  city: string | null;
  startsOn: Date | string | null;
  endsOn?: Date | string | null;
  editable: boolean;
}) {
  const [state, formAction] = useActionState(updateEventDetailsAction, null);
  const option = useMemo(
    () =>
      EVENT_TYPE_OPTIONS.find((item) => item.id === eventType) ??
      EVENT_TYPE_OPTIONS[0]!,
    [eventType],
  );

  if (!editable) {
    const subtitle = [coupleNames, city].filter(Boolean).join(" · ");
    const dateLabel = formatEventDateRange(startsOn, endsOn);
    return (
      <div className="gc-panel p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Event details
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-[var(--muted)]">Title</dt>
            <dd className="mt-1 text-sm font-medium text-[var(--foreground)]">
              {title}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">{option.peopleLabel}</dt>
            <dd className="mt-1 text-sm font-medium text-[var(--foreground)]">
              {coupleNames?.trim() || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">City</dt>
            <dd className="mt-1 text-sm font-medium text-[var(--foreground)]">
              {city?.trim() || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">{option.dateLabel}</dt>
            <dd className="mt-1 text-sm font-medium text-[var(--foreground)]">
              {dateLabel || "—"}
            </dd>
          </div>
        </dl>
        {!subtitle && !dateLabel ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            No names, city, or date set yet.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form action={formAction} className="gc-panel space-y-5 p-5">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Event details
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Update the title, people, city, and date used across Overview and
          readiness.
        </p>
      </div>

      <input type="hidden" name="eventId" value={eventId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="event-title">Event title</Label>
          <Input
            id="event-title"
            name="title"
            required
            maxLength={120}
            defaultValue={title}
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="event-people">{option.peopleLabel}</Label>
          <Input
            id="event-people"
            name="coupleNames"
            maxLength={120}
            defaultValue={coupleNames ?? ""}
            placeholder={option.peoplePlaceholder}
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="event-city">City (optional)</Label>
          <Input
            id="event-city"
            name="city"
            maxLength={80}
            defaultValue={city ?? ""}
            placeholder="Delhi"
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="event-starts-on">{option.dateLabel}</Label>
          <Input
            id="event-starts-on"
            name="startsOn"
            type="date"
            defaultValue={toDateInput(startsOn)}
            className="mt-1.5 h-11"
          />
        </div>
        <div>
          <Label htmlFor="event-ends-on">End date (optional)</Label>
          <Input
            id="event-ends-on"
            name="endsOn"
            type="date"
            defaultValue={toDateInput(endsOn)}
            className="mt-1.5 h-11"
          />
        </div>
      </div>

      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      {state?.ok ? <FormMessage message="Event details saved" /> : null}
      <SubmitButton pendingLabel="Saving…">Save details</SubmitButton>
    </form>
  );
}
