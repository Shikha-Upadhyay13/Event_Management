"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { importGuestResponsesAction } from "@/actions/guest-responses";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { parseRepliesCsv } from "@/lib/replies-csv";

export function ImportRepliesCsv({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

  function loadFile(file: File | undefined) {
    setMessage(null);
    setPreview(null);
    setCsv("");
    setFileName(file?.name ?? null);
    if (!file) return;
    if (file.size > 400_000) {
      setTone("error");
      setMessage("CSV is too large. Keep the file under 400 KB.");
      return;
    }
    startTransition(async () => {
      try {
        const text = await file.text();
        const parsed = parseRepliesCsv(text);
        if (!parsed.ok) {
          setTone("error");
          setMessage(parsed.error);
          return;
        }
        setCsv(text);
        setPreview(
          `${parsed.households.length} household${parsed.households.length === 1 ? "" : "s"} · ${parsed.rowCount} row${parsed.rowCount === 1 ? "" : "s"}. Phone matches will update existing replies.`,
        );
        setTone("success");
      } catch {
        setTone("error");
        setMessage("Could not read that file.");
      }
    });
  }

  function importCsv() {
    if (!csv) return;
    setMessage(null);
    startTransition(async () => {
      const result = await importGuestResponsesAction({ eventId, csv });
      if (result?.error) {
        setTone("error");
        setMessage(result.error);
        return;
      }
      setTone("success");
      setMessage(result?.message ?? "Guest list imported");
      setCsv("");
      setPreview(null);
      setFileName(null);
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--foreground)]">
            Import guest-list CSV
          </p>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            Use the same columns as Download CSV. Matching phones update
            existing households.
          </p>
        </div>
        <label className="inline-flex cursor-pointer">
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event) => loadFile(event.target.files?.[0])}
          />
          <span className="inline-flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] px-4 text-sm font-medium text-[var(--accent-hover)]">
            {fileName ? "Choose another file" : "Choose CSV"}
          </span>
        </label>
      </div>
      {fileName ? (
        <p className="mt-3 text-xs text-[var(--muted)]">{fileName}</p>
      ) : null}
      {preview ? (
        <p className="mt-2 text-sm text-[var(--foreground)]">{preview}</p>
      ) : null}
      {csv ? (
        <Button
          type="button"
          className="mt-3"
          disabled={pending}
          onClick={importCsv}
        >
          {pending ? "Importing…" : "Import households"}
        </Button>
      ) : null}
      <FormMessage
        message={message}
        tone={tone}
      />
    </div>
  );
}
