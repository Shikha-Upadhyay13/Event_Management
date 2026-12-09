"use client";

import { useActionState, useEffect, useState } from "react";
import { addEventVendorAction } from "@/actions/vendors";
import { FormMessage } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { VENDOR_CATEGORY_LABELS } from "@/lib/vendors";
import type { VendorCategory } from "@prisma/client";

type EventOption = {
  id: string;
  title: string;
  ceremonies: Array<{ id: string; label: string }>;
};

type ExistingPin = {
  eventId: string;
  ceremonyId: string | null;
};

export function PinVendorForm({
  vendorId,
  vendorName,
  vendorCategory,
  events,
  existingPins,
  defaultEventId,
}: {
  vendorId: string;
  vendorName: string;
  vendorCategory: VendorCategory;
  events: EventOption[];
  existingPins: ExistingPin[];
  defaultEventId?: string;
}) {
  const [eventId, setEventId] = useState(
    defaultEventId && events.some((event) => event.id === defaultEventId)
      ? defaultEventId
      : (events[0]?.id ?? ""),
  );
  const [state, formAction] = useActionState(addEventVendorAction, null);

  useEffect(() => {
    if (
      defaultEventId &&
      events.some((event) => event.id === defaultEventId)
    ) {
      setEventId(defaultEventId);
    }
  }, [defaultEventId, events]);

  if (events.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Create an event to pin {vendorName} to your roster.
      </p>
    );
  }

  const selected = events.find((event) => event.id === eventId) ?? events[0];
  const pin = existingPins.find((item) => item.eventId === eventId);
  const pinnedCeremonyLabel = pin?.ceremonyId
    ? selected?.ceremonies.find((ceremony) => ceremony.id === pin.ceremonyId)
        ?.label
    : null;

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="vendorId" value={vendorId} />
      <div>
        <Label htmlFor={`pin-event-${vendorId}`}>Event</Label>
        <select
          id={`pin-event-${vendorId}`}
          name="eventId"
          value={eventId}
          onChange={(event) => setEventId(event.target.value)}
          className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
        >
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor={`pin-ceremony-${vendorId}`}>Agenda segment</Label>
        <select
          id={`pin-ceremony-${vendorId}`}
          name="ceremonyId"
          defaultValue={pin?.ceremonyId ?? ""}
          key={`${eventId}-${pin?.ceremonyId ?? "none"}`}
          className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
        >
          <option value="">Whole event</option>
          {(selected?.ceremonies ?? []).map((ceremony) => (
            <option key={ceremony.id} value={ceremony.id}>
              {ceremony.label}
            </option>
          ))}
        </select>
      </div>
      {pin ? (
        <p className="text-xs text-[var(--accent-hover)]">
          On your roster
          {pinnedCeremonyLabel ? ` · ${pinnedCeremonyLabel}` : " · whole event"}
          . Saving updates the assignment.
        </p>
      ) : (
        <p className="text-xs text-[var(--muted)]">
          Pin this {VENDOR_CATEGORY_LABELS[vendorCategory].toLowerCase()} so it
          shows on Timeline and the run-of-day sheet.
        </p>
      )}
      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      {state?.ok ? (
        <FormMessage message={state.message ?? "Pinned"} tone="success" />
      ) : null}
      <SubmitButton className="w-full">
        {pin ? "Update pin" : "Add to event"}
      </SubmitButton>
    </form>
  );
}
