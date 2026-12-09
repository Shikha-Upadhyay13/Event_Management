"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { VendorCategory } from "@prisma/client";
import {
  removeEventVendorAction,
  updateEventVendorAction,
} from "@/actions/vendors";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { VENDOR_CATEGORY_LABELS } from "@/lib/vendors";

export type EventVendorPin = {
  id: string;
  ceremonyId: string | null;
  hostNote: string | null;
  vendor: {
    id: string;
    name: string;
    slug: string;
    category: VendorCategory;
    phone: string | null;
    city: string;
  };
};

type CeremonyOption = { id: string; label: string };

export function EventVendorsPanel({
  eventId,
  pins,
  ceremonies,
  canEdit,
}: {
  eventId: string;
  pins: EventVendorPin[];
  ceremonies: CeremonyOption[];
  canEdit: boolean;
}) {
  const [updateState, updateAction] = useActionState(
    updateEventVendorAction,
    null,
  );
  const [removeState, removeAction] = useActionState(
    removeEventVendorAction,
    null,
  );

  const bySegment = new Map<string, EventVendorPin[]>();
  for (const pin of pins) {
    const key = pin.ceremonyId ?? "event";
    const list = bySegment.get(key) ?? [];
    list.push(pin);
    bySegment.set(key, list);
  }

  const sections: Array<{ key: string; label: string; items: EventVendorPin[] }> =
    [
      {
        key: "event",
        label: "Whole event",
        items: bySegment.get("event") ?? [],
      },
      ...ceremonies.map((ceremony) => ({
        key: ceremony.id,
        label: ceremony.label,
        items: bySegment.get(ceremony.id) ?? [],
      })),
    ].filter((section) => section.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Vendor roster
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Vendors pinned from Match or the directory. Assign them to a
            segment so they appear on the run-of-day sheet.
          </p>
        </div>
        <Button asChild size="sm" variant="secondary">
          <Link href={`/vendors/match?eventId=${eventId}`}>Find vendors</Link>
        </Button>
      </div>

      {updateState?.error ? (
        <FormMessage message={updateState.error} tone="error" />
      ) : null}
      {updateState?.ok ? (
        <FormMessage
          message={updateState.message ?? "Updated"}
          tone="success"
        />
      ) : null}
      {removeState?.error ? (
        <FormMessage message={removeState.error} tone="error" />
      ) : null}
      {removeState?.ok ? (
        <FormMessage
          message={removeState.message ?? "Removed"}
          tone="success"
        />
      ) : null}

      {pins.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] px-6 py-12 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl">
            No vendors pinned yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Match vendors to this event, then add them to the roster.
          </p>
          <Button asChild className="mt-5">
            <Link href={`/vendors/match?eventId=${eventId}`}>
              Open vendor match
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {sections.map((section) => (
            <section key={section.key} className="space-y-3">
              <h3 className="text-sm font-semibold tracking-wide text-[var(--muted)] uppercase">
                {section.label}
              </h3>
              <ul className="space-y-3">
                {section.items.map((pin) => (
                  <li
                    key={pin.id}
                    className="gc-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/vendors/${pin.vendor.slug}`}
                        className="font-[family-name:var(--font-display)] text-lg text-[var(--foreground)] hover:text-[var(--accent-hover)]"
                      >
                        {pin.vendor.name}
                      </Link>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {VENDOR_CATEGORY_LABELS[pin.vendor.category]} ·{" "}
                        {pin.vendor.city}
                        {pin.vendor.phone ? ` · ${pin.vendor.phone}` : ""}
                      </p>
                      {pin.hostNote ? (
                        <p className="mt-2 text-sm text-[var(--foreground)]">
                          {pin.hostNote}
                        </p>
                      ) : null}
                    </div>
                    {canEdit ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <form
                          action={updateAction}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <input type="hidden" name="eventId" value={eventId} />
                          <input
                            type="hidden"
                            name="eventVendorId"
                            value={pin.id}
                          />
                          <select
                            name="ceremonyId"
                            defaultValue={pin.ceremonyId ?? ""}
                            className="h-9 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-sm"
                          >
                            <option value="">Whole event</option>
                            {ceremonies.map((ceremony) => (
                              <option key={ceremony.id} value={ceremony.id}>
                                {ceremony.label}
                              </option>
                            ))}
                          </select>
                          <SubmitButton size="sm" variant="secondary">
                            Save
                          </SubmitButton>
                        </form>
                        <form action={removeAction}>
                          <input type="hidden" name="eventId" value={eventId} />
                          <input
                            type="hidden"
                            name="eventVendorId"
                            value={pin.id}
                          />
                          <SubmitButton size="sm" variant="ghost">
                            Remove
                          </SubmitButton>
                        </form>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
