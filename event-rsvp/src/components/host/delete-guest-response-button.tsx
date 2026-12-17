"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteGuestResponseAction } from "@/actions/guest-responses";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";

export function DeleteGuestResponseButton({
  responseId,
  respondentName,
  redirectTo,
  size = "sm",
}: {
  responseId: string;
  respondentName: string;
  redirectTo?: string;
  size?: "sm" | "default";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="inline-flex flex-col items-end gap-1">
      {error ? <FormMessage message={error} tone="error" /> : null}
      <Button
        type="button"
        variant="danger"
        size={size}
        disabled={pending}
        onClick={() => {
          const name = respondentName.trim() || "this household";
          if (
            !window.confirm(
              `Delete the reply from ${name}? Plate counts and allergy notes for this household will be removed. This cannot be undone.`,
            )
          ) {
            return;
          }
          setError(null);
          startTransition(async () => {
            const formData = new FormData();
            formData.set("responseId", responseId);
            if (redirectTo) {
              formData.set("redirectTo", redirectTo);
            }
            const result = await deleteGuestResponseAction(formData);
            if (result?.error) {
              setError(result.error);
              return;
            }
            if (!redirectTo) {
              router.refresh();
            }
          });
        }}
      >
        {pending ? "Deleting…" : "Delete reply"}
      </Button>
    </div>
  );
}
