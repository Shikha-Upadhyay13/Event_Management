"use client";

import { useActionState } from "react";
import { updateGuestResponseAction } from "@/actions/guest-responses";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";

export function GuestContactForm({
  responseId,
  respondentName,
  phone,
  partySize,
  notes,
}: {
  responseId: string;
  respondentName: string;
  phone: string | null;
  partySize: number;
  notes: string | null;
}) {
  const [state, formAction] = useActionState(updateGuestResponseAction, null);

  return (
    <form action={formAction} className="gc-panel space-y-4 p-5">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Contact details
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Fix the name, phone, or party size so WhatsApp nudges and catering
          counts stay accurate.
        </p>
      </div>

      <input type="hidden" name="responseId" value={responseId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="guest-name">Household name</Label>
          <Input
            id="guest-name"
            name="respondentName"
            required
            minLength={2}
            maxLength={100}
            defaultValue={respondentName}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="guest-phone">Phone (optional)</Label>
          <Input
            id="guest-phone"
            name="phone"
            maxLength={20}
            defaultValue={phone ?? ""}
            placeholder="+91 98…"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="guest-party-size">Party size</Label>
          <Input
            id="guest-party-size"
            name="partySize"
            type="number"
            min={1}
            max={30}
            required
            defaultValue={partySize}
            className="mt-1.5 w-28"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="guest-notes">Notes (optional)</Label>
        <Textarea
          id="guest-notes"
          name="notes"
          maxLength={500}
          defaultValue={notes ?? ""}
          rows={3}
          className="mt-1.5"
          placeholder="Traveling from Jaipur, arriving late…"
        />
      </div>

      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      {state?.ok ? (
        <FormMessage message={state.message ?? "Contact details saved"} />
      ) : null}
      <SubmitButton pendingLabel="Saving…">Save contact</SubmitButton>
    </form>
  );
}
