import Link from "next/link";
import type { ReactNode } from "react";
import type { BudgetBand, VendorCategory } from "@prisma/client";
import { VendorAvatar } from "@/components/host/vendor-avatar";
import {
  BUDGET_BAND_LABELS,
  VENDOR_CATEGORY_LABELS,
  VENDOR_COVER_CLASS,
  formatStartingPrice,
} from "@/lib/vendors";
import { cn } from "@/lib/utils";

export function VendorCard({
  vendor,
  href,
  eyebrow,
  footer,
}: {
  vendor: {
    name: string;
    slug: string;
    category: VendorCategory;
    city: string;
    area: string | null;
    budgetBand: BudgetBand;
    startingPriceInr: number | null;
    shortBio: string;
    avatarUrl?: string | null;
    isFeatured?: boolean;
  };
  href?: string;
  eyebrow?: string;
  footer?: ReactNode;
}) {
  const price = formatStartingPrice(vendor.startingPriceInr);
  const to = href ?? `/vendors/${vendor.slug}`;

  return (
    <Link
      href={to}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-soft-border)] hover:shadow-[var(--shadow-md)]"
    >
      <div
        className={cn(
          "relative h-28 bg-gradient-to-br",
          VENDOR_COVER_CLASS[vendor.category],
        )}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.22),transparent_45%)]" />
        {eyebrow ? (
          <span className="absolute top-3 left-3 rounded-full bg-black/25 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase backdrop-blur-sm">
            {eyebrow}
          </span>
        ) : null}
        {vendor.isFeatured ? (
          <span className="absolute top-3 right-3 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[var(--accent-hover)] uppercase">
            Featured
          </span>
        ) : null}
        <div className="absolute -bottom-7 left-5">
          <VendorAvatar
            name={vendor.name}
            slug={vendor.slug}
            category={vendor.category}
            avatarUrl={vendor.avatarUrl}
            size="lg"
            className="border-[3px] border-[var(--surface)] shadow-[var(--shadow-md)]"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pt-10 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-[family-name:var(--font-display)] text-xl leading-tight text-[var(--foreground)] transition-colors group-hover:text-[var(--accent-hover)]">
              {vendor.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {VENDOR_CATEGORY_LABELS[vendor.category]} · {vendor.city}
              {vendor.area ? ` · ${vendor.area}` : ""}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--foreground)]">
            {BUDGET_BAND_LABELS[vendor.budgetBand]}
          </span>
        </div>

        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--foreground)]/85">
          {vendor.shortBio}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <p className="text-sm text-[var(--muted)]">
            {price
              ? `From ${price}${vendor.category === "CATERING" ? " / plate" : ""}`
              : "Quote on request"}
          </p>
          <span className="text-sm font-medium text-[var(--accent-hover)]">
            View →
          </span>
        </div>
        {footer ? <div className="mt-3">{footer}</div> : null}
      </div>
    </Link>
  );
}
