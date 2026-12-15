import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VendorCard } from "@/components/host/vendor-card";
import { prisma } from "@/lib/prisma";
import {
  BUDGET_BAND_LABELS,
  BUDGET_BANDS,
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABELS,
  isBudgetBand,
  isVendorCategory,
} from "@/lib/vendors";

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
      OR: [
        { hostId: session.user.id },
        { members: { some: { userId: session.user.id } } },
      ],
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
      <div className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-8 shadow-[var(--shadow-sm)] sm:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,var(--hero-glow),transparent_42%),linear-gradient(135deg,transparent_40%,color-mix(in_srgb,var(--accent-soft)_55%,transparent))]" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-hover)] uppercase">
              Curated directory
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight">
              Vendors
            </h1>
            <p className="mt-2 text-[var(--muted)]">
              Profiles with faces, city, and budget — starting in Delhi. Browse
              the list or match them to your live RSVP counts.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/vendors/match">Match to my event</Link>
          </Button>
        </div>
      </div>

      <form
        action="/vendors"
        method="get"
        className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 p-4 shadow-[var(--shadow-sm)] backdrop-blur sm:p-5"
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
              <Link
                href={`/vendors?city=${encodeURIComponent(defaultCityHint)}`}
              >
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
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {vendors.map((vendor) => (
            <li key={vendor.id}>
              <VendorCard vendor={vendor} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
