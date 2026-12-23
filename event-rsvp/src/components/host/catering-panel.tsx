"use client";

import { useState, useTransition } from "react";
import { updateBufferAction } from "@/actions/events";
import { capacityStatus } from "@/lib/capacity";
import {
  buildCateringShareText,
  type AllergyNoteEntry,
  type CeremonyCateringSummary,
} from "@/lib/catering";
import { waMeLink } from "@/lib/whatsapp";
import { FormMessage } from "@/components/ui/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function CateringPanel({
  eventId,
  eventTitle,
  bufferPercent,
  summaries,
  allergies = [],
  responseCount,
}: {
  eventId: string;
  eventTitle: string;
  bufferPercent: number;
  summaries: CeremonyCateringSummary[];
  allergies?: AllergyNoteEntry[];
  responseCount: number;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [shareTone, setShareTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

  const shareText = buildCateringShareText({
    eventTitle,
    summaries,
    allergies,
  });

  function copySheet() {
    setShareMessage(null);
    startTransition(async () => {
      try {
        await navigator.clipboard.writeText(shareText);
        setShareTone("success");
        setShareMessage("Catering sheet copied");
      } catch {
        setShareTone("error");
        setShareMessage("Could not copy. Try again.");
      }
    });
  }

  function shareWhatsApp() {
    setShareMessage(null);
    startTransition(() => {
      window.open(waMeLink(shareText), "_blank", "noopener,noreferrer");
      setShareTone("success");
      setShareMessage("Opened WhatsApp · catering");
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            Catering sheet
          </h2>
          <p className="text-sm text-[var(--muted)]">
            {responseCount} household {responseCount === 1 ? "reply" : "replies"}{" "}
            so far. Guarantee uses confirmed guests plus your buffer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={copySheet}
          >
            Copy sheet
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={shareWhatsApp}
          >
            WhatsApp
          </Button>
          <Button asChild variant="secondary" size="sm">
            <a href={`/events/${eventId}/catering/export`}>Download CSV</a>
          </Button>
        </div>
      </div>

      <FormMessage message={shareMessage} tone={shareTone} />

      <form
        className="flex flex-wrap items-end gap-3"
        action={async (formData) => {
          try {
            const result = await updateBufferAction(formData);
            setMessage(
              result && "error" in result && result.error
                ? result.error
                : "Buffer updated",
            );
          } catch {
            setMessage("Update failed. Try again.");
          }
        }}
      >
        <input type="hidden" name="eventId" value={eventId} />
        <div>
          <Label htmlFor="bufferPercent">Walk-in buffer (%)</Label>
          <Input
            id="bufferPercent"
            name="bufferPercent"
            type="number"
            min={0}
            max={25}
            defaultValue={bufferPercent}
            className="mt-1.5 w-28"
          />
        </div>
        <SubmitButton variant="outline" pendingLabel="Updating…">
          Update buffer
        </SubmitButton>
        <FormMessage
          message={message}
          tone={message && message !== "Buffer updated" ? "error" : "success"}
        />
      </form>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[var(--surface-muted)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Ceremony</th>
              <th className="px-4 py-3 font-medium">Confirmed</th>
              <th className="px-4 py-3 font-medium">Veg</th>
              <th className="px-4 py-3 font-medium">Non-veg</th>
              <th className="px-4 py-3 font-medium">Jain</th>
              <th className="px-4 py-3 font-medium">Child</th>
              <th className="px-4 py-3 font-medium">Other</th>
              <th className="px-4 py-3 font-medium">Unspecified</th>
              <th className="px-4 py-3 font-medium">Maybe</th>
              <th className="px-4 py-3 font-medium">Guarantee</th>
              <th className="px-4 py-3 font-medium">Capacity</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((row) => {
              const seats = capacityStatus(
                row.capacity,
                row.confirmedGuests,
                row.maybeGuests,
              );
              return (
              <tr key={row.ceremonyId} className="border-t border-[var(--border)]">
                <td className="px-4 py-3 font-medium">
                  {row.label}
                  {seats.warning ? (
                    <p
                      className={`mt-1 text-xs font-normal ${
                        seats.state === "over"
                          ? "text-[var(--danger)]"
                          : "text-[var(--accent-hover)]"
                      }`}
                    >
                      {seats.warning}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3">{row.confirmedGuests}</td>
                <td className="px-4 py-3">{row.meals.VEG}</td>
                <td className="px-4 py-3">{row.meals.NON_VEG}</td>
                <td className="px-4 py-3">{row.meals.JAIN}</td>
                <td className="px-4 py-3">{row.meals.CHILD}</td>
                <td className="px-4 py-3">{row.meals.OTHER}</td>
                <td className="px-4 py-3">{row.meals.UNSPECIFIED}</td>
                <td className="px-4 py-3">{row.maybeGuests}</td>
                <td className="px-4 py-3 font-semibold text-[var(--accent)]">
                  {row.recommendedGuarantee}
                </td>
                <td className="px-4 py-3">
                  {seats.capacity ?? "—"}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="gc-panel space-y-3 p-5">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-xl">
            Allergies & dietary notes
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            From households marked yes or maybe — share with the caterer
            alongside plate counts.
          </p>
        </div>
        {allergies.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--muted)]">
            No allergy notes yet. Guests can add them when they RSVP.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {allergies.map((entry) => (
              <li
                key={`${entry.ceremonyId}-${entry.respondentName}-${entry.note}`}
                className="px-4 py-3 text-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium text-[var(--foreground)]">
                    {entry.respondentName}
                    <span className="font-normal text-[var(--muted)]">
                      {" "}
                      · {entry.ceremonyLabel}
                    </span>
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {entry.partySize}{" "}
                    {entry.partySize === 1 ? "person" : "people"}
                    {entry.attending === "MAYBE" ? " · maybe" : ""}
                  </p>
                </div>
                <p className="mt-1 text-[var(--foreground)]">{entry.note}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
