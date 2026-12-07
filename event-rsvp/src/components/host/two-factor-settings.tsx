"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  confirmTwoFactorSetupAction,
  disableTwoFactorAction,
  startTwoFactorSetupAction,
} from "@/actions/two-factor";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<{
    secret: string;
    qrDataUrl: string;
  } | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [pendingStart, startTransition] = useTransition();
  const [confirmState, confirmAction] = useActionState(
    confirmTwoFactorSetupAction,
    null,
  );
  const [disableState, disableAction] = useActionState(
    disableTwoFactorAction,
    null,
  );

  useEffect(() => {
    if (confirmState?.ok && confirmState.backupCodes) {
      setBackupCodes(confirmState.backupCodes);
      setSetup(null);
      router.refresh();
    }
  }, [confirmState, router]);

  useEffect(() => {
    if (disableState?.ok) {
      router.refresh();
    }
  }, [disableState, router]);

  function beginSetup() {
    setStartError(null);
    startTransition(async () => {
      const result = await startTwoFactorSetupAction();
      if (result.error || !result.ok) {
        setStartError(result.error ?? "Could not start 2FA setup.");
        return;
      }
      setBackupCodes(null);
      setSetup({ secret: result.secret, qrDataUrl: result.qrDataUrl });
    });
  }

  if (backupCodes) {
    return (
      <div className="space-y-4">
        <FormMessage message="Two-factor authentication is on." />
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="text-sm font-medium text-[var(--foreground)]">
            Save these backup codes
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Each code works once if you lose your authenticator.
          </p>
          <ul className="mt-4 grid gap-2 font-mono text-sm sm:grid-cols-2">
            {backupCodes.map((code) => (
              <li
                key={code}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 tracking-wider"
              >
                {code}
              </li>
            ))}
          </ul>
        </div>
        <Button type="button" variant="outline" onClick={() => setBackupCodes(null)}>
          Done
        </Button>
      </div>
    );
  }

  if (setup) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={setup.qrDataUrl}
            alt="Authenticator QR code"
            className="h-[220px] w-[220px] rounded-2xl border border-[var(--border)] bg-white p-2"
          />
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-sm text-[var(--muted)]">
              Scan with Google Authenticator, 1Password, Authy, or any TOTP app.
              Or enter this key manually:
            </p>
            <code className="block break-all rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs tracking-wide text-[var(--foreground)]">
              {setup.secret}
            </code>
            <form action={confirmAction} className="space-y-3 pt-2">
              <div>
                <Label htmlFor="confirm-2fa">Confirm with a 6-digit code</Label>
                <Input
                  id="confirm-2fa"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  required
                  className="mt-1.5 max-w-xs tracking-[0.2em]"
                />
              </div>
              {confirmState?.error ? (
                <FormMessage message={confirmState.error} tone="error" />
              ) : null}
              <div className="flex flex-wrap gap-2">
                <SubmitButton pendingLabel="Enabling…">Enable 2FA</SubmitButton>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSetup(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (enabled) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-hover)]">
            Enabled
          </span>
          <p className="text-sm text-[var(--muted)]">
            Sign-in requires an authenticator code after email or Google.
          </p>
        </div>
        <form action={disableAction} className="max-w-md space-y-3">
          <div>
            <Label htmlFor="disable-2fa">Code to disable 2FA</Label>
            <Input
              id="disable-2fa"
              name="code"
              placeholder="Authenticator or backup code"
              required
              className="mt-1.5"
            />
          </div>
          {disableState?.error ? (
            <FormMessage message={disableState.error} tone="error" />
          ) : null}
          {disableState?.ok ? (
            <FormMessage message="Two-factor authentication turned off." />
          ) : null}
          <SubmitButton variant="danger" pendingLabel="Disabling…">
            Disable 2FA
          </SubmitButton>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)]">
          Off
        </span>
        <p className="text-sm text-[var(--muted)]">
          Add an authenticator app for a second step after sign-in.
        </p>
      </div>
      {startError ? <FormMessage message={startError} tone="error" /> : null}
      <Button type="button" onClick={beginSetup} disabled={pendingStart}>
        {pendingStart ? "Preparing…" : "Set up 2FA"}
      </Button>
    </div>
  );
}
