"use client";

import { useEffect, useState, useTransition } from "react";
import {
  getReplyDigestAction,
  sendHostDigestAction,
  sendWhatsAppDigestAction,
} from "@/actions/digest";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import {
  HOST_PREFERENCES_EVENT,
  readHostPreferences,
} from "@/lib/host-preferences";
import { waMeLink } from "@/lib/whatsapp";

export function ReplyDigestBar({
  eventId,
  emailConfigured,
  whatsappCloudConfigured,
}: {
  eventId: string;
  emailConfigured: boolean;
  whatsappCloudConfigured?: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [phone, setPhone] = useState("");
  const [emailDigestsEnabled, setEmailDigestsEnabled] = useState(true);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    function applyPrefs() {
      const prefs = readHostPreferences();
      if (prefs.digestPhone) {
        setPhone(prefs.digestPhone);
      }
      setEmailDigestsEnabled(prefs.emailDigestReplies);
    }
    applyPrefs();
    window.addEventListener(HOST_PREFERENCES_EVENT, applyPrefs);
    return () => window.removeEventListener(HOST_PREFERENCES_EVENT, applyPrefs);
  }, []);

  function copySummary() {
    setMessage(null);
    startTransition(async () => {
      const result = await getReplyDigestAction(eventId);
      if (result.error || !result.text) {
        setTone("error");
        setMessage(result.error ?? "Could not build summary.");
        return;
      }
      await navigator.clipboard.writeText(result.text);
      setTone("success");
      setMessage("WhatsApp summary copied");
    });
  }

  function openWaMe() {
    setMessage(null);
    startTransition(async () => {
      const result = await getReplyDigestAction(eventId);
      if (result.error || !result.text) {
        setTone("error");
        setMessage(result.error ?? "Could not build summary.");
        return;
      }
      window.open(waMeLink(result.text, phone || null), "_blank", "noopener,noreferrer");
      setTone("success");
      setMessage("Opened WhatsApp share");
    });
  }

  function emailSummary() {
    setMessage(null);
    startTransition(async () => {
      const result = await sendHostDigestAction(eventId);
      if (result.error) {
        setTone("error");
        setMessage(result.error);
        return;
      }
      setTone("success");
      setMessage("Digest emailed to you");
    });
  }

  function sendCloud() {
    setMessage(null);
    startTransition(async () => {
      const result = await sendWhatsAppDigestAction(eventId, phone);
      if (result.error) {
        setTone("error");
        setMessage(result.error);
        return;
      }
      setTone("success");
      setMessage("Sent via WhatsApp Cloud API");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={copySummary}
        >
          {pending ? "Working…" : "Copy WhatsApp summary"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={openWaMe}
        >
          Open wa.me
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending || !emailConfigured || !emailDigestsEnabled}
          title={
            !emailDigestsEnabled
              ? "Turn on reply digest emails in Settings → Notifications"
              : emailConfigured
                ? "Email this summary to yourself"
                : "Add AUTH_RESEND_KEY to email digests"
          }
          onClick={emailSummary}
        >
          Email me digest
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor={`wa-phone-${eventId}`} className="text-xs text-[var(--muted)]">
            Phone for WhatsApp (optional, with country code)
          </label>
          <Input
            id={`wa-phone-${eventId}`}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="+9198…"
            className="mt-1"
          />
        </div>
        {whatsappCloudConfigured ? (
          <Button
            type="button"
            size="sm"
            disabled={pending || !phone.trim()}
            onClick={sendCloud}
          >
            Send via Cloud API
          </Button>
        ) : (
          <p className="pb-2 text-xs text-[var(--muted)]">
            Cloud API optional — set WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID
          </p>
        )}
      </div>
      <FormMessage message={message} tone={tone} />
    </div>
  );
}
