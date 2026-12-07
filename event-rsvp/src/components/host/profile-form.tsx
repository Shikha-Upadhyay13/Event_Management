"use client";

import { useActionState } from "react";
import { updateHostProfileAction } from "@/actions/profile";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function ProfileForm({
  email,
  name,
}: {
  email: string;
  name: string;
}) {
  const [state, formAction] = useActionState(updateHostProfileAction, null);

  return (
    <form action={formAction} className="w-full space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            value={email}
            disabled
            className="mt-1.5 opacity-80"
          />
        </div>
        <div>
          <Label htmlFor="name">Display name</Label>
          <Input
            id="name"
            name="name"
            defaultValue={name}
            required
            maxLength={80}
            className="mt-1.5"
          />
        </div>
      </div>
      {state?.error && <FormMessage message={state.error} tone="error" />}
      {state?.ok && <FormMessage message="Profile saved" />}
      <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
    </form>
  );
}
