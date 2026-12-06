"use client";

import { useState } from "react";
import { updateBufferAction } from "@/actions/events";
import type { CeremonyCateringSummary } from "@/lib/catering";
import { FormMessage } from "@/components/ui/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

export function CateringPanel({
  eventId,
  bufferPercent,
  summaries,
  responseCount,
}: {
  eventId: string;
  bufferPercent: number;
  summaries: CeremonyCateringSummary[];
  responseCount: number;
}) {
  const [message, setMessage] = useState<string | null>(null);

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
        <Button asChild variant="secondary">
          <a href={`/events/${eventId}/catering/export`}>Download CSV</a>
        </Button>
      </div>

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
              <th className="px-4 py-3 font-medium">Maybe</th>
              <th className="px-4 py-3 font-medium">Guarantee</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((row) => (
              <tr key={row.ceremonyId} className="border-t border-[var(--border)]">
                <td className="px-4 py-3 font-medium">{row.label}</td>
                <td className="px-4 py-3">{row.confirmedGuests}</td>
                <td className="px-4 py-3">{row.meals.VEG}</td>
                <td className="px-4 py-3">{row.meals.NON_VEG}</td>
                <td className="px-4 py-3">{row.meals.JAIN}</td>
                <td className="px-4 py-3">{row.meals.CHILD}</td>
                <td className="px-4 py-3">{row.maybeGuests}</td>
                <td className="px-4 py-3 font-semibold text-[var(--accent)]">
                  {row.recommendedGuarantee}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
