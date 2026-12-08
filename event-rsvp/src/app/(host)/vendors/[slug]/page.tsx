import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import {
  BUDGET_BAND_LABELS,
  VENDOR_CATEGORY_LABELS,
  formatStartingPrice,
} from "@/lib/vendors";

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const { slug } = await params;
  const vendor = await prisma.vendor.findFirst({
    where: { slug, isActive: true },
  });

  if (!vendor) {
    notFound();
  }

  const price = formatStartingPrice(vendor.startingPriceInr);
  const waLink = vendor.phone
    ? `https://wa.me/${vendor.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hi ${vendor.name}, I found you on GatherCount and wanted to ask about availability for our wedding.`,
      )}`
    : null;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div>
        <Link
          href="/vendors"
          className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          ← All vendors
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[var(--muted)] uppercase">
              {VENDOR_CATEGORY_LABELS[vendor.category]}
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight text-[var(--foreground)]">
              {vendor.name}
            </h1>
            <p className="mt-2 text-[var(--muted)]">
              {vendor.city}
              {vendor.area ? ` · ${vendor.area}` : ""} ·{" "}
              {BUDGET_BAND_LABELS[vendor.budgetBand]}
              {vendor.isFeatured ? " · Featured" : ""}
            </p>
          </div>
          {price ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-right shadow-[var(--shadow-sm)]">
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

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 px-6 py-6 shadow-[var(--shadow-sm)]">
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
          <p className="mt-4 text-sm text-[var(--muted)]">
            Languages: {vendor.languages.join(", ")}
          </p>
        ) : null}
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 px-6 py-6 shadow-[var(--shadow-sm)]">
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Contact
        </h2>
        <dl className="mt-4 divide-y divide-[var(--border)] text-sm">
          {vendor.phone ? (
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[var(--muted)]">Phone</dt>
              <dd>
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
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[var(--muted)]">Email</dt>
              <dd>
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
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[var(--muted)]">Website</dt>
              <dd>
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
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[var(--muted)]">Instagram</dt>
              <dd>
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

        <div className="mt-5 flex flex-wrap gap-2">
          {waLink ? (
            <Button asChild>
              <a href={waLink} target="_blank" rel="noreferrer">
                WhatsApp vendor
              </a>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/vendors">Back to directory</Link>
          </Button>
        </div>
      </section>

      {vendor.portfolioUrls.length > 0 ? (
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 px-6 py-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Portfolio
          </h2>
          <ul className="mt-4 space-y-2">
            {vendor.portfolioUrls.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-[var(--accent-hover)] underline-offset-2 hover:underline"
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
