"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { verifyTwoFactorLoginAction } from "@/actions/two-factor";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function TwoFactorChallengeForm() {
  const router = useRouter();
  const [state, formAction] = useActionState(verifyTwoFactorLoginAction, null);

  useEffect(() => {
    if (state?.ok) {
      router.replace("/dashboard");
      router.refresh();
    }
  }, [state?.ok, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="code">Authentication code</Label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          required
          className="mt-1.5 tracking-[0.2em]"
        />
      </div>
      {state?.error ? <FormMessage message={state.error} tone="error" /> : null}
      <SubmitButton className="w-full" pendingLabel="Verifying…">
        Continue
      </SubmitButton>
    </form>
  );
}
