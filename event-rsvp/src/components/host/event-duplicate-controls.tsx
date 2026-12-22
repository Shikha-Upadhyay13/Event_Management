"use client";

import { useActionState } from "react";
import { duplicateEventAction } from "@/actions/events";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function EventDuplicateControls({ eventId }: { eventId: string }) {
  const [state, action] = useActionState(duplicateEventAction, null);

  return (
    <div className="gc-panel space-y-3 p-5">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Duplicate event
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Start a new draft with the same segments, venues, notes, and invite
          wording. Guests, replies, vendors, team, and dates are not copied.
        </p>
      </div>
      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      <form action={action}>
        <input type="hidden" name="eventId" value={eventId} />
        <SubmitButton variant="outline" pendingLabel="Duplicating…">
          Duplicate as draft
        </SubmitButton>
      </form>
    </div>
  );
}
