"use client";

import { useState, useTransition } from "react";
import type { CeremonyCateringSummary } from "@/lib/catering";
import {
  buildRunOfDayText,
  formatCeremonyTimeRange,
  groupCeremoniesByDay,
  type TimelineCeremony,
  type TimelineVendor,
} from "@/lib/timeline";
import { waMeLink } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";

export function TimelinePanel({
  eventTitle,
  coupleNames,
  city,
  ceremonies,
  summaries,
  vendors = [],
  onEditCeremonies,
}: {
  eventTitle: string;
  coupleNames: string | null;
  city: string | null;
  ceremonies: TimelineCeremony[];
  summaries: CeremonyCateringSummary[];
  vendors?: TimelineVendor[];
  onEditCeremonies?: () => void;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();
  const groups = groupCeremoniesByDay(ceremonies);
  const scheduledCount = ceremonies.filter((item) => item.startsAt).length;
  const wholeEventVendors = vendors.filter((vendor) => !vendor.ceremonyId);

  function digestText() {
    return buildRunOfDayText({
      eventTitle,
      coupleNames,
      city,
      ceremonies,
      summaries,
      vendors,
    });
  }

  function copyRunOfDay() {
    setMessage(null);
    startTransition(async () => {
      try {
        await navigator.clipboard.writeText(digestText());
        setTone("success");
        setMessage("Run-of-day copied");
      } catch {
        setTone("error");
        setMessage("Could not copy. Try again.");
      }
    });
  }

  function openWhatsApp() {
    setMessage(null);
    startTransition(() => {
      window.open(waMeLink(digestText()), "_blank", "noopener,noreferrer");
      setTone("success");
      setMessage("Opened WhatsApp share");
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Run of day
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {scheduledCount} of {ceremonies.length} segments have a start time.
            Headcounts come from live RSVPs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onEditCeremonies ? (
            <Button type="button" size="sm" variant="outline" onClick={onEditCeremonies}>
              Edit times
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={copyRunOfDay}
          >
            Copy run-of-day
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={openWhatsApp}
          >
            Share on WhatsApp
          </Button>
        </div>
      </div>
      <FormMessage message={message} tone={tone} />

      {groups.map((group) => (
        <section key={group.key} className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide text-[var(--muted)] uppercase">
            {group.label}
          </h3>
          <ol className="relative space-y-3 border-l border-[var(--border)] pl-5">
            {group.items.map((ceremony) => {
              const summary = summaries.find(
                (item) => item.ceremonyId === ceremony.id,
              );
              return (
                <li key={ceremony.id} className="relative">
                  <span className="absolute top-4 -left-[1.6rem] h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-4 ring-[var(--background)]" />
                  <div className="gc-panel p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[var(--accent-hover)]">
                          {formatCeremonyTimeRange(
                            ceremony.startsAt,
                            ceremony.endsAt,
                          )}
                        </p>
                        <h4 className="mt-1 font-[family-name:var(--font-display)] text-xl text-[var(--foreground)]">
                          {ceremony.label}
                        </h4>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          {ceremony.venue || "Venue not set"}
                        </p>
                      </div>
                      {summary ? (
                        <div className="rounded-2xl bg-[var(--accent-soft)] px-3 py-2 text-right text-xs text-[var(--accent-hover)]">
                          <p className="font-semibold">
                            {summary.confirmedGuests} confirmed
                          </p>
                          <p className="mt-0.5">
                            {summary.maybeGuests} maybe · guarantee{" "}
                            {summary.recommendedGuarantee}
                          </p>
                        </div>
                      ) : null}
                    </div>
                    {ceremony.hostNotes ? (
                      <p className="mt-3 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--foreground)]">
                        {ceremony.hostNotes}
                      </p>
                    ) : null}
                    {vendors.filter(
                      (vendor) => vendor.ceremonyId === ceremony.id,
                    ).length > 0 ? (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {vendors
                          .filter(
                            (vendor) => vendor.ceremonyId === ceremony.id,
                          )
                          .map((vendor) => (
                            <li
                              key={vendor.id}
                              className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs text-[var(--foreground)]"
                            >
                              {vendor.name}
                              <span className="text-[var(--muted)]">
                                {" "}
                                · {vendor.categoryLabel}
                              </span>
                              {vendor.phone ? (
                                <a
                                  href={`tel:${vendor.phone}`}
                                  className="ml-1 text-[var(--accent-hover)] hover:underline"
                                >
                                  {vendor.phone}
                                </a>
                              ) : null}
                            </li>
                          ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {wholeEventVendors.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide text-[var(--muted)] uppercase">
            Whole-event vendors
          </h3>
          <ul className="flex flex-wrap gap-2">
            {wholeEventVendors.map((vendor) => (
              <li
                key={vendor.id}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--foreground)]"
              >
                {vendor.name}
                <span className="text-[var(--muted)]">
                  {" "}
                  · {vendor.categoryLabel}
                </span>
                {vendor.phone ? (
                  <a
                    href={`tel:${vendor.phone}`}
                    className="ml-1 text-[var(--accent-hover)] hover:underline"
                  >
                    {vendor.phone}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
