import type { BudgetBand, Vendor, VendorCategory } from "@prisma/client";
import type { CeremonyCateringSummary } from "@/lib/catering";
import { BUDGET_BAND_LABELS, VENDOR_CATEGORY_LABELS } from "@/lib/vendors";

export type MatchMealMix = {
  veg: number;
  nonVeg: number;
  jain: number;
  child: number;
  other: number;
  unspecified: number;
};

export type EventMatchProfile = {
  eventId: string;
  title: string;
  city: string | null;
  startsOn: Date | string | null;
  peakGuarantee: number;
  peakCeremonyLabel: string | null;
  mealMix: MatchMealMix;
  suggestedBudget: BudgetBand;
  replyCount: number;
};

export type VendorMatchResult = {
  vendor: Vendor;
  score: number;
  reasons: string[];
  estimatedCateringSpendInr: number | null;
};

const BUDGET_RANK: Record<BudgetBand, number> = {
  VALUE: 0,
  MID: 1,
  PREMIUM: 2,
  LUXURY: 3,
};

/** Infer a budget band from peak headcount (rough India wedding heuristic). */
export function suggestBudgetFromHeadcount(peakGuarantee: number): BudgetBand {
  if (peakGuarantee >= 400) return "LUXURY";
  if (peakGuarantee >= 220) return "PREMIUM";
  if (peakGuarantee >= 100) return "MID";
  return "VALUE";
}

export function buildEventMatchProfile(input: {
  eventId: string;
  title: string;
  city: string | null;
  startsOn: Date | string | null;
  replyCount: number;
  summaries: CeremonyCateringSummary[];
}): EventMatchProfile {
  let peakGuarantee = 0;
  let peakCeremonyLabel: string | null = null;
  const mealMix: MatchMealMix = {
    veg: 0,
    nonVeg: 0,
    jain: 0,
    child: 0,
    other: 0,
    unspecified: 0,
  };

  for (const summary of input.summaries) {
    if (summary.recommendedGuarantee >= peakGuarantee) {
      peakGuarantee = summary.recommendedGuarantee;
      peakCeremonyLabel = summary.label;
    }
    mealMix.veg += summary.meals.VEG;
    mealMix.nonVeg += summary.meals.NON_VEG;
    mealMix.jain += summary.meals.JAIN;
    mealMix.child += summary.meals.CHILD;
    mealMix.other += summary.meals.OTHER;
    mealMix.unspecified += summary.meals.UNSPECIFIED;
  }

  return {
    eventId: input.eventId,
    title: input.title,
    city: input.city,
    startsOn: input.startsOn,
    peakGuarantee,
    peakCeremonyLabel,
    mealMix,
    suggestedBudget: suggestBudgetFromHeadcount(peakGuarantee),
    replyCount: input.replyCount,
  };
}

function cityMatches(vendorCity: string, eventCity: string | null) {
  if (!eventCity?.trim()) return { score: 8, reason: null as string | null };
  const a = vendorCity.trim().toLowerCase();
  const b = eventCity.trim().toLowerCase();
  if (a === b) return { score: 40, reason: `Same city as your event (${vendorCity})` };
  if (a.includes(b) || b.includes(a)) {
    return { score: 28, reason: `Nearby city match (${vendorCity})` };
  }
  return { score: 0, reason: null };
}

function budgetFit(
  vendorBand: BudgetBand,
  preferred: BudgetBand,
): { score: number; reason: string | null } {
  const delta = Math.abs(BUDGET_RANK[vendorBand] - BUDGET_RANK[preferred]);
  if (delta === 0) {
    return {
      score: 28,
      reason: `Budget band matches ${BUDGET_BAND_LABELS[preferred]}`,
    };
  }
  if (delta === 1) {
    return {
      score: 16,
      reason: `Close budget fit (${BUDGET_BAND_LABELS[vendorBand]})`,
    };
  }
  if (delta === 2) {
    return { score: 6, reason: null };
  }
  return { score: 0, reason: null };
}

function cateringFit(
  vendor: Vendor,
  profile: EventMatchProfile,
): { score: number; reason: string | null; spend: number | null } {
  if (vendor.category !== "CATERING" || !vendor.startingPriceInr) {
    return { score: 0, reason: null, spend: null };
  }
  if (profile.peakGuarantee <= 0) {
    return {
      score: 6,
      reason: "Caterer available once RSVPs fill in",
      spend: null,
    };
  }

  const spend = vendor.startingPriceInr * profile.peakGuarantee;
  const vegShare =
    profile.mealMix.veg + profile.mealMix.jain + profile.mealMix.child;
  const totalMeals =
    vegShare +
      profile.mealMix.nonVeg +
      profile.mealMix.other +
      profile.mealMix.unspecified || profile.peakGuarantee;
  const vegRatio = vegShare / Math.max(totalMeals, 1);

  let score = 18;
  let reason = `Est. ${profile.peakGuarantee} plates × ₹${vendor.startingPriceInr.toLocaleString("en-IN")} ≈ ₹${spend.toLocaleString("en-IN")}`;

  if (vegRatio >= 0.55) {
    score += 8;
    reason += " · strong veg/Jain share in your RSVPs";
  } else if (profile.mealMix.nonVeg > profile.mealMix.veg) {
    score += 4;
    reason += " · non-veg leaning RSVPs";
  }

  return { score, reason, spend };
}

function categoryBonus(
  category: VendorCategory,
  profile: EventMatchProfile,
  categoryFilter?: VendorCategory,
): { score: number; reason: string | null } {
  if (categoryFilter && category !== categoryFilter) {
    return { score: -1000, reason: null };
  }

  if (category === "CATERING" && profile.peakGuarantee > 0) {
    return {
      score: 12,
      reason: `Useful for peak ${profile.peakCeremonyLabel ?? "ceremony"} guarantee`,
    };
  }
  if (category === "PHOTOGRAPHY" || category === "VIDEOGRAPHY") {
    return { score: 6, reason: null };
  }
  if (category === "PLANNER" && profile.replyCount > 0) {
    return { score: 5, reason: "Day-of help once guest counts firm up" };
  }
  return { score: 2, reason: null };
}

export function scoreVendorForEvent(
  vendor: Vendor,
  profile: EventMatchProfile,
  options?: {
    preferredBudget?: BudgetBand;
    category?: VendorCategory;
    requireCity?: boolean;
  },
): VendorMatchResult | null {
  const preferred = options?.preferredBudget ?? profile.suggestedBudget;
  const city = cityMatches(vendor.city, profile.city);

  if (options?.requireCity && profile.city && city.score < 28) {
    return null;
  }

  if (options?.category && vendor.category !== options.category) {
    return null;
  }

  const budget = budgetFit(vendor.budgetBand, preferred);
  const catering = cateringFit(vendor, profile);
  const category = categoryBonus(vendor.category, profile, options?.category);

  if (category.score < 0) return null;

  let score =
    city.score +
    budget.score +
    catering.score +
    category.score +
    (vendor.isFeatured ? 5 : 0);

  // Soft penalty when event has a city and vendor is elsewhere
  if (profile.city && city.score === 0) {
    score -= 18;
  }

  const reasons = [
    city.reason,
    budget.reason,
    catering.reason,
    category.reason,
    vendor.isFeatured ? "Featured in GatherCount curation" : null,
  ].filter(Boolean) as string[];

  return {
    vendor,
    score: Math.max(0, score),
    reasons,
    estimatedCateringSpendInr: catering.spend,
  };
}

export function matchVendorsForEvent(
  vendors: Vendor[],
  profile: EventMatchProfile,
  options?: {
    preferredBudget?: BudgetBand;
    category?: VendorCategory;
    requireCity?: boolean;
    limit?: number;
  },
): VendorMatchResult[] {
  const scored = vendors
    .map((vendor) => scoreVendorForEvent(vendor, profile, options))
    .filter((row): row is VendorMatchResult => row != null)
    .sort((a, b) => b.score - a.score || a.vendor.name.localeCompare(b.vendor.name));

  const limit = options?.limit ?? 12;
  return scored.slice(0, limit);
}

export function describeMatchProfile(profile: EventMatchProfile) {
  const parts = [
    profile.city ? `City ${profile.city}` : "City not set",
    `peak ${profile.peakGuarantee} plates` +
      (profile.peakCeremonyLabel ? ` (${profile.peakCeremonyLabel})` : ""),
    `suggested budget ${BUDGET_BAND_LABELS[profile.suggestedBudget]}`,
  ];
  return parts.join(" · ");
}

export function compactVendorForAssistant(match: VendorMatchResult) {
  return {
    name: match.vendor.name,
    slug: match.vendor.slug,
    category: VENDOR_CATEGORY_LABELS[match.vendor.category],
    city: match.vendor.city,
    budget: BUDGET_BAND_LABELS[match.vendor.budgetBand],
    score: match.score,
    reasons: match.reasons,
    startingPriceInr: match.vendor.startingPriceInr,
    estimatedCateringSpendInr: match.estimatedCateringSpendInr,
    phone: match.vendor.phone,
  };
}
