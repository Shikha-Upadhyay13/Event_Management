import type { BudgetBand, VendorCategory } from "@prisma/client";

export const VENDOR_CATEGORY_LABELS: Record<VendorCategory, string> = {
  PHOTOGRAPHY: "Photography",
  VIDEOGRAPHY: "Videography",
  CATERING: "Catering",
  DECOR: "Decor",
  MUSIC_DJ: "Music / DJ",
  MAKEUP: "Makeup",
  MEHENDI_ARTIST: "Mehendi artist",
  VENUE: "Venue",
  PLANNER: "Planner",
  OTHER: "Other",
};

export const BUDGET_BAND_LABELS: Record<BudgetBand, string> = {
  VALUE: "Value",
  MID: "Mid",
  PREMIUM: "Premium",
  LUXURY: "Luxury",
};

export const VENDOR_CATEGORIES = Object.keys(
  VENDOR_CATEGORY_LABELS,
) as VendorCategory[];

export const BUDGET_BANDS = Object.keys(BUDGET_BAND_LABELS) as BudgetBand[];

export function formatStartingPrice(amount: number | null | undefined) {
  if (amount == null) return null;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isVendorCategory(value: string): value is VendorCategory {
  return value in VENDOR_CATEGORY_LABELS;
}

export function isBudgetBand(value: string): value is BudgetBand {
  return value in BUDGET_BAND_LABELS;
}
