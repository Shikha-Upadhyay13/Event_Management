"use client";

import { useActionState, useState } from "react";
import { deleteHostAccountAction } from "@/actions/account";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export type AccountDeletionImpact = {
  ownedEventCount: number;
  guestResponseCount: number;
  sharedMembershipCount: number;
};

export function DeleteAccountPanel({
  email,
  twoFactorEnabled,
  impact,
}: {
  email: string;
  twoFactorEnabled: boolean;
  impact: AccountDeletionImpact;
}) {
  const [confirmEmail, setConfirmEmail] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [state, formAction] = useActionState(deleteHostAccountAction, null);

  const emailMatches =
    confirmEmail.trim().toLowerCase() === email.trim().toLowerCase();
  const canSubmit = emailMatches && acknowledged;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--danger)]/25 bg-[var(--surface-muted)] px-4 py-4 text-sm text-[var(--muted)]">
        <p className="font-medium text-[var(--foreground)]">
          This permanently deletes your GatherCount account.
        </p>
        <ul className="mt-3 space-y-2">
          <li>
            · {impact.ownedEventCount} event
            {impact.ownedEventCount === 1 ? "" : "s"} you host
            {impact.guestResponseCount > 0
              ? ` and ${impact.guestResponseCount} guest ${impact.guestResponseCount === 1 ? "reply" : "replies"}`
              : ""}{" "}
            will be erased.
          </li>
          <li>
            · Co-hosts lose access unless you transfer primary host on each
            event&apos;s Team tab first.
          </li>
          {impact.sharedMembershipCount > 0 ? (
            <li>
              · You will be removed from {impact.sharedMembershipCount} shared
              event
              {impact.sharedMembershipCount === 1 ? "" : "s"} (those events
              stay).
            </li>
          ) : null}
          <li>· Sign-in sessions and authenticator settings are cleared.</li>
        </ul>
      </div>

      <form action={formAction} className="space-y-4">
        <div>
          <Label htmlFor="confirmEmail">
            Type <span className="font-semibold">{email}</span> to confirm
          </Label>
          <Input
            id="confirmEmail"
            name="confirmEmail"
            value={confirmEmail}
            onChange={(event) => setConfirmEmail(event.target.value)}
            autoComplete="off"
            className="mt-1.5"
            placeholder={email}
          />
        </div>

        {twoFactorEnabled ? (
          <div>
            <Label htmlFor="delete-2fa-code">
              Authenticator or backup code
            </Label>
            <Input
              id="delete-2fa-code"
              name="code"
              className="mt-1.5"
              placeholder="6-digit or backup code"
              autoComplete="one-time-code"
            />
          </div>
        ) : null}

        <label className="flex items-start gap-3 text-sm text-[var(--foreground)]">
          <input
            type="checkbox"
            name="acknowledge"
            value="yes"
            checked={acknowledged}
            onChange={(event) => setAcknowledged(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[var(--border)]"
          />
          <span>
            I understand this cannot be undone
            {impact.ownedEventCount > 0
              ? `, including ${impact.ownedEventCount} hosted event${impact.ownedEventCount === 1 ? "" : "s"} and guest RSVPs`
              : ""}
            .
          </span>
        </label>

        {state?.error ? (
          <FormMessage message={state.error} tone="error" />
        ) : null}

        <SubmitButton
          variant="danger"
          disabled={!canSubmit}
          pendingLabel="Deleting…"
        >
          Delete my account forever
        </SubmitButton>
      </form>
    </div>
  );
}
