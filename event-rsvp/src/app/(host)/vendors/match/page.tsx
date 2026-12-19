import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { PinVendorForm } from "@/components/host/pin-vendor-form";
import { VendorCard } from "@/components/host/vendor-card";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { getVendorMatchesForEvent } from "@/lib/vendor-match-query";
import { describeMatchProfile } from "@/lib/vendor-match";
import {
  BUDGET_BAND_LABELS,
  BUDGET_BANDS,
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABELS,
  isBudgetBand,
  isVendorCategory,
} from "@/lib/vendors";

export default async function VendorMatchPage({
  searchParams,
}: {
  searchParams: Promise<{
    eventId?: string;
    budget?: string;
    category?: string;
    cityOnly?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const params = await searchParams;
  const events = await withDbRetry(() =>
    prisma.event.findMany({
      where: {
        OR: [
          { hostId: session.user.id },
          { members: { some: { userId: session.user.id } } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        city: true,
        ceremonies: {
          orderBy: { sortOrder: "asc" },
          select: { id: true, label: true },
        },
      },
    }),
  );

  const eventId = params.eventId?.trim() || events[0]?.id;
  const budget =
    params.budget && isBudgetBand(params.budget) ? params.budget : undefined;
  const category =
    params.category && isVendorCategory(params.category)
      ? params.category
      : undefined;
  const cityOnly = params.cityOnly === "1";

  const [result, existingPins] = await Promise.all([
    eventId != null
      ? getVendorMatchesForEvent(eventId, session.user.id, {
          preferredBudget: budget,
          category,
          requireCity: cityOnly,
          limit: 15,
        })
      : Promise.resolve(null),
    eventId != null
      ? withDbRetry(() =>
          prisma.eventVendor.findMany({
            where: { eventId },
            select: { vendorId: true, ceremonyId: true, eventId: true },
          }),
        )
      : Promise.resolve([]),
  ]);

  const pinEvents = events.map((event) => ({
    id: event.id,
    title: event.title,
    ceremonies: event.ceremonies,
  }));

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-8 shadow-[var(--shadow-sm)] sm:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,var(--hero-glow),transparent_45%)]" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-hover)] uppercase">
            Match · v3
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight">
            Match vendors to your counts
          </h1>
          <p className="mt-2 text-[var(--muted)]">
            Shortlist from live peak plate guarantees, city, and budget — using
            only curated GatherCount vendor profiles.
          </p>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] px-6 py-14 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl">
            Create an event first
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Matching uses your RSVP catering sheet.
          </p>
          <Button asChild className="mt-5">
            <Link href="/events/new">New wedding</Link>
          </Button>
        </div>
      ) : (
        <>
          <form
            action="/vendors/match"
            method="get"
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-[var(--shadow-sm)] sm:p-5"
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <label htmlFor="eventId" className="text-sm text-[var(--muted)]">
                  Event
                </label>
                <select
                  id="eventId"
                  name="eventId"
                  defaultValue={eventId}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                >
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                      {event.city ? ` · ${event.city}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="budget" className="text-sm text-[var(--muted)]">
                  Preferred budget
                </label>
                <select
                  id="budget"
                  name="budget"
                  defaultValue={budget ?? result?.profile.suggestedBudget ?? ""}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="">Auto from headcount</option>
                  {BUDGET_BANDS.map((value) => (
                    <option key={value} value={value}>
                      {BUDGET_BAND_LABELS[value]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="category"
                  className="text-sm text-[var(--muted)]"
                >
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  defaultValue={category ?? ""}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                >
                  <option value="">All categories</option>
                  {VENDOR_CATEGORIES.map((value) => (
                    <option key={value} value={value}>
                      {VENDOR_CATEGORY_LABELS[value]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 pb-2 text-sm text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    name="cityOnly"
                    value="1"
                    defaultChecked={cityOnly}
                    className="h-4 w-4 rounded border-[var(--border)]"
                  />
                  Same city only
                </label>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="submit" variant="secondary">
                Update shortlist
              </Button>
              <Button asChild variant="ghost">
                <Link href="/vendors">Browse all</Link>
              </Button>
            </div>
          </form>

          {result ? (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--accent-soft)]/40 px-5 py-4">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {result.profile.title}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {describeMatchProfile(result.profile)}
                  {!budget
                    ? ` · auto budget ${BUDGET_BAND_LABELS[result.profile.suggestedBudget]}`
                    : ""}
                </p>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Meal mix from RSVPs: veg {result.profile.mealMix.veg} ·
                  non-veg {result.profile.mealMix.nonVeg} · Jain{" "}
                  {result.profile.mealMix.jain} · child{" "}
                  {result.profile.mealMix.child} · other{" "}
                  {result.profile.mealMix.other}
                  {result.profile.mealMix.unspecified > 0
                    ? ` · unspecified ${result.profile.mealMix.unspecified}`
                    : ""}
                </p>
              </div>

              {result.matches.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[var(--border)] px-6 py-12 text-center text-sm text-[var(--muted)]">
                  No vendors matched these filters. Broaden budget or turn off
                  same-city only.
                </div>
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {result.matches.map((match, index) => {
                    const pinsForVendor = existingPins
                      .filter((pin) => pin.vendorId === match.vendor.id)
                      .map((pin) => ({
                        eventId: pin.eventId,
                        ceremonyId: pin.ceremonyId,
                      }));
                    const onRoster = pinsForVendor.some(
                      (pin) => pin.eventId === eventId,
                    );
                    return (
                      <li key={match.vendor.id} className="flex flex-col gap-3">
                        <VendorCard
                          vendor={match.vendor}
                          eyebrow={
                            onRoster
                              ? `#${index + 1} · on roster`
                              : `#${index + 1} · score ${match.score}`
                          }
                          footer={
                            <ul className="space-y-1.5">
                              {match.reasons.slice(0, 3).map((reason) => (
                                <li
                                  key={reason}
                                  className="flex gap-2 text-xs text-[var(--muted)]"
                                >
                                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                                  {reason}
                                </li>
                              ))}
                              {match.estimatedCateringSpendInr != null ? (
                                <li className="pt-1 text-xs font-medium text-[var(--foreground)]">
                                  ~₹
                                  {match.estimatedCateringSpendInr.toLocaleString(
                                    "en-IN",
                                  )}{" "}
                                  peak spend
                                </li>
                              ) : null}
                            </ul>
                          }
                        />
                        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]">
                          <PinVendorForm
                            vendorId={match.vendor.id}
                            vendorName={match.vendor.name}
                            vendorCategory={match.vendor.category}
                            events={pinEvents}
                            existingPins={pinsForVendor}
                            defaultEventId={eventId}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
