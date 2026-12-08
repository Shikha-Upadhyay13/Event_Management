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

/** Soft cover washes for vendor cards (avoid flat single-color blocks). */
export const VENDOR_COVER_CLASS: Record<VendorCategory, string> = {
  PHOTOGRAPHY: "from-[#243044] via-[#4f6b5c] to-[#d2b48c]",
  VIDEOGRAPHY: "from-[#1c2430] via-[#35556a] to-[#8fa8b8]",
  CATERING: "from-[#3a2a1f] via-[#8a5a32] to-[#e2c08a]",
  DECOR: "from-[#2f3d32] via-[#6d8f6a] to-[#d7c4a3]",
  MUSIC_DJ: "from-[#1f2a28] via-[#3f6d62] to-[#c4b48a]",
  MAKEUP: "from-[#3a2c28] via-[#8a6358] to-[#e6cfc4]",
  MEHENDI_ARTIST: "from-[#3a2818] via-[#a56b2f] to-[#e8c98a]",
  VENUE: "from-[#1e2c28] via-[#3f6b5c] to-[#b7d0c3]",
  PLANNER: "from-[#243038] via-[#4a6d78] to-[#c5d5d0]",
  OTHER: "from-[#2a3038] via-[#5a6a72] to-[#c8d0d4]",
};

const AVATAR_BG: Record<VendorCategory, string> = {
  PHOTOGRAPHY: "e4f3ef,d5c9b4",
  VIDEOGRAPHY: "dbe7ef,c5d5d0",
  CATERING: "f3e6d2,e4f3ef",
  DECOR: "e8f0e4,efe8da",
  MUSIC_DJ: "ebe4f0,e4f3ef",
  MAKEUP: "f3e4ea,efe8da",
  MEHENDI_ARTIST: "f0e4d2,e8f0e4",
  VENUE: "dceee8,efe8da",
  PLANNER: "e2ebe8,d5c9b4",
  OTHER: "e8ebef,efe8da",
};

export function vendorInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GC";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function defaultVendorAvatarUrl(
  slug: string,
  category: VendorCategory,
) {
  const backgroundColor = AVATAR_BG[category] ?? "e4f3ef,efe8da";
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(slug)}&backgroundColor=${backgroundColor}&radius=50`;
}

export function resolveVendorAvatarUrl(input: {
  slug: string;
  category: VendorCategory;
  avatarUrl?: string | null;
}) {
  return input.avatarUrl?.trim() || defaultVendorAvatarUrl(input.slug, input.category);
}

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
