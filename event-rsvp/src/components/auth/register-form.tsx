"use client";

import { useActionState } from "react";
import { registerAction } from "@/actions/auth";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, null);

  return (
    <form action={action} className="space-y-4">
      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      <div>
        <Label htmlFor="name">Your name</Label>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          className="mt-1.5 h-11"
        />
      </div>
      <div>
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          required
          className="mt-1.5 h-11"
        />
      </div>
      <div>
        <Label htmlFor="email">Email (optional)</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          className="mt-1.5 h-11"
        />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="mt-1.5 h-11"
        />
      </div>
      <div>
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="mt-1.5 h-11"
        />
      </div>
      <SubmitButton className="w-full" size="lg" pendingLabel="Creating…">
        Create account
      </SubmitButton>
    </form>
  );
}
