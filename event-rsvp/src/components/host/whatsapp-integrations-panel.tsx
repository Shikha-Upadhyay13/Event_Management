"use client";

import { useActionState, useEffect, useState } from "react";
import { testWhatsAppConnectionAction } from "@/actions/whatsapp";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  readHostPreferences,
  writeHostPreferences,
} from "@/lib/host-preferences";
import type { WhatsAppOpsStatus } from "@/lib/whatsapp-ops";
import { cn } from "@/lib/utils";

export function WhatsAppIntegrationsPanel({
  status,
}: {
  status: WhatsAppOpsStatus;
}) {
  const [phone, setPhone] = useState("");
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [state, formAction] = useActionState(
    testWhatsAppConnectionAction,
    null,
  );

  useEffect(() => {
    const prefs = readHostPreferences();
    if (prefs.digestPhone) {
      setPhone(prefs.digestPhone);
    }
  }, []);

  function saveDigestPhone(next: string) {
    const prefs = readHostPreferences();
    writeHostPreferences({ ...prefs, digestPhone: next.trim() });
    setPrefsSaved(true);
    window.setTimeout(() => setPrefsSaved(false), 1600);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-4">
        <div className="min-w-0 max-w-xl">
          <p className="text-sm font-medium text-[var(--foreground)]">
            Cloud API status
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">{status.hint}</p>
          {status.maskedPhoneNumberId ? (
            <p className="mt-2 text-xs text-[var(--muted)]">
              Phone number id · {status.maskedPhoneNumberId}
            </p>
          ) : null}
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
            status.cloudConfigured
              ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
              : "bg-[var(--surface)] text-[var(--muted)]",
          )}
        >
          {status.cloudConfigured ? "Configured" : "Not configured"}
        </span>
      </div>

      <div>
        <p className="text-sm font-medium text-[var(--foreground)]">
          Setup checklist
        </p>
        <ul className="mt-3 space-y-2">
          {status.checklist.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-3 rounded-2xl border border-[var(--border)] px-3 py-3 text-sm"
            >
              <span
                className={cn(
                  "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                  item.done
                    ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                    : "border border-[var(--border)] text-[var(--muted)]",
                )}
                aria-hidden
              >
                {item.done ? "✓" : "·"}
              </span>
              <span
                className={
                  item.done
                    ? "text-[var(--foreground)]"
                    : "text-[var(--muted)]"
                }
              >
                {item.label}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[var(--muted)]">
          Tokens stay server-side. Set them in Vercel / your host env — never
          paste secrets into this page.
        </p>
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-6">
        <div>
          <p className="text-sm font-medium text-[var(--foreground)]">
            Default digest phone
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Saved on this device and pre-filled on event reply digests.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem] flex-1">
            <Label htmlFor="digest-phone">Phone with country code</Label>
            <Input
              id="digest-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              onBlur={() => saveDigestPhone(phone)}
              placeholder="+91…"
              className="mt-1.5"
            />
          </div>
          <button
            type="button"
            className="h-10 rounded-md border border-[var(--border)] px-3 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            onClick={() => saveDigestPhone(phone)}
          >
            Save on device
          </button>
        </div>
        {prefsSaved ? (
          <FormMessage message="Digest phone saved on this device" />
        ) : null}
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-6">
        <div>
          <p className="text-sm font-medium text-[var(--foreground)]">
            Send a test message
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Confirms the token and phone number id. Meta may reject cold numbers
            outside an open customer window.
          </p>
        </div>
        <form action={formAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="phone" value={phone} />
          <div className="min-w-[14rem] flex-1">
            <Label htmlFor="test-phone">Test recipient</Label>
            <Input
              id="test-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+91…"
              className="mt-1.5"
              disabled={!status.cloudConfigured}
            />
          </div>
          <SubmitButton
            disabled={!status.cloudConfigured || !phone.trim()}
            pendingLabel="Sending…"
          >
            Send test
          </SubmitButton>
        </form>
        {state?.error ? (
          <FormMessage message={state.error} tone="error" />
        ) : null}
        {state?.ok ? (
          <FormMessage
            message={state.message ?? "Test sent"}
            tone="success"
          />
        ) : null}
      </div>
    </div>
  );
}
