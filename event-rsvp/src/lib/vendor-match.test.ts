import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Vendor } from "@prisma/client";
import {
  buildEventMatchProfile,
  matchVendorsForEvent,
  suggestBudgetFromHeadcount,
} from "@/lib/vendor-match";

function vendor(partial: Partial<Vendor> & Pick<Vendor, "name" | "slug" | "category">): Vendor {
  return {
    id: partial.id ?? partial.slug,
    name: partial.name,
    slug: partial.slug,
    category: partial.category,
    city: partial.city ?? "Delhi",
    area: partial.area ?? null,
    budgetBand: partial.budgetBand ?? "MID",
    startingPriceInr: partial.startingPriceInr ?? null,
    shortBio: partial.shortBio ?? "bio",
    description: null,
    phone: null,
    email: null,
    websiteUrl: null,
    instagramUrl: null,
    avatarUrl: partial.avatarUrl ?? null,
    portfolioUrls: [],
    languages: [],
    isFeatured: partial.isFeatured ?? false,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

describe("vendor match", () => {
  it("suggests higher budget bands for larger headcounts", () => {
    assert.equal(suggestBudgetFromHeadcount(40), "VALUE");
    assert.equal(suggestBudgetFromHeadcount(150), "MID");
    assert.equal(suggestBudgetFromHeadcount(300), "PREMIUM");
    assert.equal(suggestBudgetFromHeadcount(500), "LUXURY");
  });

  it("ranks same-city caterers highly for peak plate counts", () => {
    const profile = buildEventMatchProfile({
      eventId: "e1",
      title: "Demo",
      city: "Delhi",
      startsOn: null,
      replyCount: 12,
      summaries: [
        {
          ceremonyId: "c1",
          label: "Reception",
          confirmedGuests: 200,
          maybeGuests: 10,
          declinedGuests: 0,
          meals: {
            VEG: 120,
            NON_VEG: 70,
            JAIN: 10,
            CHILD: 0,
            OTHER: 0,
            UNSPECIFIED: 0,
          },
          recommendedGuarantee: 214,
          bufferPercent: 7,
        },
      ],
    });

    const matches = matchVendorsForEvent(
      [
        vendor({
          name: "Local Thali",
          slug: "local-thali",
          category: "CATERING",
          city: "Delhi",
          budgetBand: "MID",
          startingPriceInr: 900,
          isFeatured: true,
        }),
        vendor({
          name: "Far Away Films",
          slug: "far-away",
          category: "VIDEOGRAPHY",
          city: "Mumbai",
          budgetBand: "LUXURY",
        }),
      ],
      profile,
    );

    assert.equal(matches[0]?.vendor.slug, "local-thali");
    assert.ok((matches[0]?.score ?? 0) > (matches[1]?.score ?? 0));
    assert.ok(
      matches[0]?.reasons.some((r) => r.toLowerCase().includes("city")),
    );
  });
});
