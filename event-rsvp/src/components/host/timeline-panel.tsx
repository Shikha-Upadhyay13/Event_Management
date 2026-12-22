"use client";

import { useState, useTransition } from "react";
import { capacityStatus } from "@/lib/capacity";
import type { CeremonyCateringSummary } from "@/lib/catering";
import {
  buildCoordinatorBriefText,
  buildRunOfDayText,
  formatCeremonyTimeRange,
  groupCeremoniesByDay,
  type TimelineCeremony,
  type TimelineContact,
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
  contacts = [],
  onEditCeremonies,
}: {
  eventTitle: string;
  coupleNames: string | null;
  city: string | null;
  ceremonies: TimelineCeremony[];
  summaries: CeremonyCateringSummary[];
  vendors?: TimelineVendor[];
  contacts?: TimelineContact[];
  onEditCeremonies?: () => void;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();
  const groups = groupCeremoniesByDay(ceremonies);
  const scheduledCount = ceremonies.filter((item) => item.startsAt).length;
  const wholeEventVendors = vendors.filter((vendor) => !vendor.ceremonyId);

  function runOfDayText() {
    return buildRunOfDayText({
      eventTitle,
      coupleNames,
      city,
      ceremonies,
      summaries,
      vendors,
    });
  }

  function briefText() {
    return buildCoordinatorBriefText({
      eventTitle,
      coupleNames,
      city,
      ceremonies,
      summaries,
      vendors,
      contacts,
    });
  }

  function copyText(label: string, text: string) {
    setMessage(null);
    startTransition(async () => {
      try {
        await navigator.clipboard.writeText(text);
        setTone("success");
        setMessage(`${label} copied`);
      } catch {
        setTone("error");
        setMessage("Could not copy. Try again.");
      }
    });
  }

  function shareWhatsApp(label: string, text: string) {
    setMessage(null);
    startTransition(() => {
      window.open(waMeLink(text), "_blank", "noopener,noreferrer");
      setTone("success");
      setMessage(`Opened WhatsApp · ${label}`);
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
            Headcounts come from live RSVPs. Use the coordinator brief for
            vendor notes and team contacts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onEditCeremonies ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onEditCeremonies}
            >
              Edit times
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() => copyText("Run-of-day", runOfDayText())}
          >
            Copy run-of-day
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() => copyText("Coordinator brief", briefText())}
          >
            Copy brief
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => shareWhatsApp("brief", briefText())}
          >
            Share brief on WhatsApp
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
              const segmentVendors = vendors.filter(
                (vendor) => vendor.ceremonyId === ceremony.id,
              );
              const seats = capacityStatus(
                ceremony.capacity,
                summary?.confirmedGuests ?? 0,
                summary?.maybeGuests ?? 0,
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
                    {seats.label ? (
                      <p
                        className={`mt-3 rounded-xl px-3 py-2 text-sm ${
                          seats.state === "over"
                            ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                            : seats.state === "ok"
                              ? "bg-[var(--surface-muted)] text-[var(--foreground)]"
                              : "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                        }`}
                      >
                        <span className="font-medium">{seats.label}</span>
                        {seats.warning ? ` · ${seats.warning}` : null}
                      </p>
                    ) : null}
                    {ceremony.hostNotes ? (
                      <p className="mt-3 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--foreground)]">
                        {ceremony.hostNotes}
                      </p>
                    ) : null}
                    {segmentVendors.length > 0 ? (
                      <ul className="mt-3 space-y-2">
                        {segmentVendors.map((vendor) => (
                          <li
                            key={vendor.id}
                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--foreground)]"
                          >
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <span className="font-medium">{vendor.name}</span>
                              <span className="text-xs text-[var(--muted)]">
                                {vendor.categoryLabel}
                              </span>
                              {vendor.phone ? (
                                <a
                                  href={`tel:${vendor.phone}`}
                                  className="text-xs text-[var(--accent-hover)] hover:underline"
                                >
                                  {vendor.phone}
                                </a>
                              ) : null}
                            </div>
                            {vendor.hostNote ? (
                              <p className="mt-1 text-xs text-[var(--muted)]">
                                {vendor.hostNote}
                              </p>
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
          <ul className="space-y-2">
            {wholeEventVendors.map((vendor) => (
              <li
                key={vendor.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              >
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-medium">{vendor.name}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {vendor.categoryLabel}
                  </span>
                  {vendor.phone ? (
                    <a
                      href={`tel:${vendor.phone}`}
                      className="text-xs text-[var(--accent-hover)] hover:underline"
                    >
                      {vendor.phone}
                    </a>
                  ) : null}
                </div>
                {vendor.hostNote ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {vendor.hostNote}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {contacts.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide text-[var(--muted)] uppercase">
            Day-of contacts
          </h3>
          <ul className="gc-panel divide-y divide-[var(--border)]">
            {contacts.map((contact) => (
              <li
                key={`${contact.email}-${contact.role}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[var(--foreground)]">
                    {contact.name?.trim() || contact.email}
                    {contact.isHost ? (
                      <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                        primary host
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[var(--muted)]">{contact.email}</p>
                </div>
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold tracking-wide text-[var(--foreground)] uppercase">
                  {contact.role}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
