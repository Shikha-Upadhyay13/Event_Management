import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { PinVendorForm } from "@/components/host/pin-vendor-form";
import { VendorAvatar } from "@/components/host/vendor-avatar";
import { prisma } from "@/lib/prisma";
import {
  BUDGET_BAND_LABELS,
  VENDOR_CATEGORY_LABELS,
  VENDOR_COVER_CLASS,
  formatStartingPrice,
} from "@/lib/vendors";
import { cn } from "@/lib/utils";

export default async function VendorDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ eventId?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const { slug } = await params;
  const { eventId: defaultEventId } = await searchParams;
  const vendor = await prisma.vendor.findFirst({
    where: { slug, isActive: true },
  });

  if (!vendor) {
    notFound();
  }

  const events = await prisma.event.findMany({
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
      ceremonies: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, label: true },
      },
    },
  });

  const existingPins = await prisma.eventVendor.findMany({
    where: {
      vendorId: vendor.id,
      eventId: { in: events.map((event) => event.id) },
    },
    select: { eventId: true, ceremonyId: true },
  });

  const price = formatStartingPrice(vendor.startingPriceInr);
  const waLink = vendor.phone
    ? `https://wa.me/${vendor.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hi ${vendor.name}, I found you on GatherCount and wanted to ask about availability for our wedding.`,
      )}`
    : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <Link
        href="/vendors"
        className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
      >
        ← All vendors
      </Link>

      <section className="overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-md)]">
        <div
          className={cn(
            "relative h-40 bg-gradient-to-br sm:h-52",
            VENDOR_COVER_CLASS[vendor.category],
          )}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.28),transparent_40%)]" />
        </div>
        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <VendorAvatar
                name={vendor.name}
                slug={vendor.slug}
                category={vendor.category}
                avatarUrl={vendor.avatarUrl}
                size="xl"
                className="border-[4px] border-[var(--surface)] shadow-[var(--shadow-md)]"
              />
              <div className="pb-1">
                <p className="text-xs font-medium tracking-[0.16em] text-[var(--muted)] uppercase">
                  {VENDOR_CATEGORY_LABELS[vendor.category]}
                </p>
                <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--foreground)] sm:text-4xl">
                  {vendor.name}
                </h1>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {vendor.city}
                  {vendor.area ? ` · ${vendor.area}` : ""} ·{" "}
                  {BUDGET_BAND_LABELS[vendor.budgetBand]}
                  {vendor.isFeatured ? " · Featured" : ""}
                </p>
              </div>
            </div>
            {price ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 sm:text-right">
                <p className="text-xs tracking-wide text-[var(--muted)] uppercase">
                  Starting from
                </p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-[var(--foreground)]">
                  {price}
                </p>
                {vendor.category === "CATERING" ? (
                  <p className="text-xs text-[var(--muted)]">per plate</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 px-6 py-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            About
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--foreground)]">
            {vendor.shortBio}
          </p>
          {vendor.description ? (
            <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
              {vendor.description}
            </p>
          ) : null}
          {vendor.languages.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {vendor.languages.map((language) => (
                <span
                  key={language}
                  className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium text-[var(--foreground)]"
                >
                  {language}
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 px-6 py-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Contact
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            {vendor.phone ? (
              <div className="rounded-2xl bg-[var(--surface-muted)] px-3 py-3">
                <dt className="text-xs text-[var(--muted)]">Phone</dt>
                <dd className="mt-1">
                  <a
                    href={`tel:${vendor.phone}`}
                    className="font-medium text-[var(--foreground)] hover:text-[var(--accent-hover)]"
                  >
                    {vendor.phone}
                  </a>
                </dd>
              </div>
            ) : null}
            {vendor.email ? (
              <div className="rounded-2xl bg-[var(--surface-muted)] px-3 py-3">
                <dt className="text-xs text-[var(--muted)]">Email</dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${vendor.email}`}
                    className="font-medium break-all text-[var(--foreground)] hover:text-[var(--accent-hover)]"
                  >
                    {vendor.email}
                  </a>
                </dd>
              </div>
            ) : null}
            {vendor.websiteUrl ? (
              <div className="rounded-2xl bg-[var(--surface-muted)] px-3 py-3">
                <dt className="text-xs text-[var(--muted)]">Website</dt>
                <dd className="mt-1">
                  <a
                    href={vendor.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--accent-hover)] underline-offset-2 hover:underline"
                  >
                    Visit site
                  </a>
                </dd>
              </div>
            ) : null}
            {vendor.instagramUrl ? (
              <div className="rounded-2xl bg-[var(--surface-muted)] px-3 py-3">
                <dt className="text-xs text-[var(--muted)]">Instagram</dt>
                <dd className="mt-1">
                  <a
                    href={vendor.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--accent-hover)] underline-offset-2 hover:underline"
                  >
                    Open profile
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-5 flex flex-col gap-2">
            {waLink ? (
              <Button asChild className="w-full">
                <a href={waLink} target="_blank" rel="noreferrer">
                  WhatsApp vendor
                </a>
              </Button>
            ) : null}
            <Button asChild variant="outline" className="w-full">
              <Link
                href={
                  defaultEventId
                    ? `/vendors/match?eventId=${defaultEventId}`
                    : `/vendors/match`
                }
              >
                Match against my event
              </Link>
            </Button>
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 px-6 py-6 shadow-[var(--shadow-sm)]">
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Pin to an event
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Add this vendor to your roster and optionally assign them to a
          ceremony or segment.
        </p>
        <div className="mt-4 max-w-md">
          <PinVendorForm
            vendorId={vendor.id}
            vendorName={vendor.name}
            vendorCategory={vendor.category}
            events={events}
            existingPins={existingPins}
            defaultEventId={defaultEventId}
          />
        </div>
      </section>

      {vendor.portfolioUrls.length > 0 ? (
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 px-6 py-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Portfolio
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {vendor.portfolioUrls.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--accent-hover)] transition-colors hover:border-[var(--accent-soft-border)]"
                >
                  {url.replace(/^https?:\/\//, "")}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-xs text-[var(--muted)]">
        GatherCount curates this list for hosts. We do not take booking payments
        yet — reach out to vendors directly.
      </p>
    </div>
  );
}
