"use client";

import { useActionState } from "react";
import {
  archiveEventAction,
  unarchiveEventAction,
} from "@/actions/events";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function EventArchiveControls({
  eventId,
  archived,
}: {
  eventId: string;
  archived: boolean;
}) {
  const [archiveState, archiveAction] = useActionState(
    archiveEventAction,
    null,
  );
  const [restoreState, restoreAction] = useActionState(
    unarchiveEventAction,
    null,
  );

  if (archived) {
    return (
      <div className="gc-panel space-y-3 border border-dashed p-5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Archived
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            This event is hidden from your active list. Guest invites are closed.
            Restore it to edit again and reopen replies.
          </p>
        </div>
        {restoreState?.error ? (
          <FormMessage message={restoreState.error} tone="error" />
        ) : null}
        {restoreState?.ok ? (
          <FormMessage message="Event restored to active." tone="success" />
        ) : null}
        <form action={restoreAction}>
          <input type="hidden" name="eventId" value={eventId} />
          <SubmitButton pendingLabel="Restoring…">Restore event</SubmitButton>
        </form>
      </div>
    );
  }

  return (
    <div className="gc-panel space-y-3 p-5">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Archive event
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Move finished events off your active dashboard. Archiving closes the
          guest invite. You can restore later.
        </p>
      </div>
      {archiveState?.error ? (
        <FormMessage message={archiveState.error} tone="error" />
      ) : null}
      {archiveState?.ok ? (
        <FormMessage message="Event archived." tone="success" />
      ) : null}
      <form
        action={archiveAction}
        onSubmit={(event) => {
          if (
            !window.confirm(
              "Archive this event? Guest replies will close until you restore it.",
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="eventId" value={eventId} />
        <SubmitButton variant="outline" pendingLabel="Archiving…">
          Archive event
        </SubmitButton>
      </form>
    </div>
  );
}
