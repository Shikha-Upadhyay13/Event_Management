"use client";

import { useActionState } from "react";
import { publishEventAction, unpublishEventAction } from "@/actions/events";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

export function EventPublishControls({
  eventId,
  draft,
}: {
  eventId: string;
  draft: boolean;
}) {
  const [publishState, publishAction] = useActionState(
    publishEventAction,
    null,
  );
  const [unpublishState, unpublishAction] = useActionState(
    unpublishEventAction,
    null,
  );

  if (draft) {
    return (
      <div className="gc-panel space-y-3 border border-dashed p-5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Draft
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Set up segments, details, and the invite message first. The guest
            link stays closed until you publish.
          </p>
        </div>
        {publishState?.error ? (
          <FormMessage message={publishState.error} tone="error" />
        ) : null}
        {publishState?.ok ? (
          <FormMessage message="Event published." tone="success" />
        ) : null}
        <form action={publishAction}>
          <input type="hidden" name="eventId" value={eventId} />
          <SubmitButton pendingLabel="Publishing…">
            Publish and open replies
          </SubmitButton>
        </form>
      </div>
    );
  }

  return (
    <div className="gc-panel space-y-3 p-5">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Back to draft
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Pause guest replies while you rework the plan. Existing replies are
          kept, and you can publish again any time.
        </p>
      </div>
      {unpublishState?.error ? (
        <FormMessage message={unpublishState.error} tone="error" />
      ) : null}
      {unpublishState?.ok ? (
        <FormMessage message="Moved to draft." tone="success" />
      ) : null}
      <form
        action={unpublishAction}
        onSubmit={(event) => {
          if (
            !window.confirm(
              "Move to draft? The guest link will close until you publish again.",
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="eventId" value={eventId} />
        <SubmitButton variant="outline" pendingLabel="Updating…">
          Move to draft
        </SubmitButton>
      </form>
    </div>
  );
}
