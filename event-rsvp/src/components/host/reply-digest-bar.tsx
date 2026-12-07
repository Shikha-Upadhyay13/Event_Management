"use client";

import { useState, useTransition } from "react";
import {
  getReplyDigestAction,
  sendHostDigestAction,
} from "@/actions/digest";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";

export function ReplyDigestBar({
  eventId,
  emailConfigured,
}: {
  eventId: string;
  emailConfigured: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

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

  return (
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
        disabled={pending || !emailConfigured}
        title={
          emailConfigured
            ? "Email this summary to yourself"
            : "Add AUTH_RESEND_KEY to email digests"
        }
        onClick={emailSummary}
      >
        Email me digest
      </Button>
      <FormMessage message={message} tone={tone} />
    </div>
  );
}
