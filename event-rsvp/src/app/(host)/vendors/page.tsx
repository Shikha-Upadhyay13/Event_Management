import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import {
  BUDGET_BAND_LABELS,
  BUDGET_BANDS,
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABELS,
  formatStartingPrice,
  isBudgetBand,
  isVendorCategory,
} from "@/lib/vendors";
import { cn } from "@/lib/utils";

export default async function VendorsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    city?: string;
    category?: string;
    budget?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const city = params.city?.trim() ?? "";
  const category =
    params.category && isVendorCategory(params.category)
      ? params.category
      : undefined;
  const budget =
    params.budget && isBudgetBand(params.budget) ? params.budget : undefined;

  const hostCities = await prisma.event.findMany({
    where: {
      hostId: session.user.id,
      city: { not: null },
    },
    select: { city: true },
    distinct: ["city"],
  });

  const defaultCityHint =
    !city && hostCities[0]?.city ? hostCities[0].city : null;

  const vendors = await prisma.vendor.findMany({
    where: {
      isActive: true,
      ...(city ? { city: { equals: city, mode: "insensitive" } } : {}),
      ...(category ? { category } : {}),
      ...(budget ? { budgetBand: budget } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { shortBio: { contains: q, mode: "insensitive" } },
              { area: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
  });

  const cities = await prisma.vendor.findMany({
    where: { isActive: true },
    select: { city: true },
    distinct: ["city"],
    orderBy: { city: "asc" },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.16em] text-[var(--muted)] uppercase">
            Curated · v2
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl tracking-tight">
            Vendors
          </h1>
          <p className="mt-2 text-[var(--muted)]">
            Hand-picked photographers, caterers, decor, music, and more —
            starting with Delhi. Filter by city, category, and budget — or match
            to your live RSVP counts.
          </p>
        </div>
        <Button asChild>
          <Link href="/vendors/match">Match to my event</Link>
        </Button>
      </div>

      <form
        method="get"
        className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-[var(--shadow-sm)] sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="xl:col-span-2">
            <label htmlFor="q" className="text-sm text-[var(--muted)]">
              Search
            </label>
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Name, area, or vibe"
              className="mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="city" className="text-sm text-[var(--muted)]">
              City
            </label>
            <select
              id="city"
              name="city"
              defaultValue={city}
              className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="">All cities</option>
              {cities.map((row) => (
                <option key={row.city} value={row.city}>
                  {row.city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="category" className="text-sm text-[var(--muted)]">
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
          <div>
            <label htmlFor="budget" className="text-sm text-[var(--muted)]">
              Budget
            </label>
            <select
              id="budget"
              name="budget"
              defaultValue={budget ?? ""}
              className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="">All bands</option>
              {BUDGET_BANDS.map((value) => (
                <option key={value} value={value}>
                  {BUDGET_BAND_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
          <Button asChild type="button" variant="ghost">
            <Link href="/vendors">Clear</Link>
          </Button>
          {defaultCityHint ? (
            <Button asChild type="button" variant="outline" size="sm">
              <Link href={`/vendors?city=${encodeURIComponent(defaultCityHint)}`}>
                Use my event city · {defaultCityHint}
              </Link>
            </Button>
          ) : null}
        </div>
      </form>

      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">
          {vendors.length} vendor{vendors.length === 1 ? "" : "s"}
        </p>
      </div>

      {vendors.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] px-6 py-14 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl">
            No vendors match
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Try another city or clear filters. Curated coverage starts in Delhi.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 shadow-[var(--shadow-sm)]">
          {vendors.map((vendor) => {
            const price = formatStartingPrice(vendor.startingPriceInr);
            return (
              <li key={vendor.id}>
                <Link
                  href={`/vendors/${vendor.slug}`}
                  className="flex flex-col gap-3 px-5 py-5 transition-colors hover:bg-[var(--surface-hover)] sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-[family-name:var(--font-display)] text-xl text-[var(--foreground)]">
                        {vendor.name}
                      </h2>
                      {vendor.isFeatured ? (
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--accent-hover)] uppercase">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {VENDOR_CATEGORY_LABELS[vendor.category]} · {vendor.city}
                      {vendor.area ? ` · ${vendor.area}` : ""}
                    </p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--foreground)]/90">
                      {vendor.shortBio}
                    </p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                        "bg-[var(--surface-muted)] text-[var(--foreground)]",
                      )}
                    >
                      {BUDGET_BAND_LABELS[vendor.budgetBand]}
                    </span>
                    {price ? (
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        From {price}
                        {vendor.category === "CATERING" ? " / plate" : ""}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
