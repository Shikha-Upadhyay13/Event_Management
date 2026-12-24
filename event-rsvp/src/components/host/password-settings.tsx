"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/actions/auth";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function PasswordSettings({ hasPassword }: { hasPassword: boolean }) {
  const [state, action] = useActionState(changePasswordAction, null);

  return (
    <form action={action} className="space-y-4">
      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      {state?.ok ? (
        <FormMessage message="Password saved." tone="success" />
      ) : null}
      {hasPassword ? (
        <div>
          <Label htmlFor="currentPassword">Current password</Label>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            className="mt-1.5"
          />
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          This account does not have a password yet. Set one so you can sign in
          with your username.
        </p>
      )}
      <div>
        <Label htmlFor="newPassword">New password</Label>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="mt-1.5"
        />
      </div>
      <SubmitButton pendingLabel="Saving…">
        {hasPassword ? "Update password" : "Set password"}
      </SubmitButton>
    </form>
  );
}
