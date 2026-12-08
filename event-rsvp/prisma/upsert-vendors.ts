import type { PrismaClient } from "@prisma/client";
import { CURATED_VENDORS } from "./vendor-data";

export async function upsertCuratedVendors(client: PrismaClient) {
  for (const vendor of CURATED_VENDORS) {
    await client.vendor.upsert({
      where: { slug: vendor.slug },
      update: {
        name: vendor.name,
        category: vendor.category,
        city: vendor.city,
        area: vendor.area,
        budgetBand: vendor.budgetBand,
        startingPriceInr: vendor.startingPriceInr,
        shortBio: vendor.shortBio,
        description: vendor.description,
        phone: vendor.phone,
        email: vendor.email,
        websiteUrl: vendor.websiteUrl,
        instagramUrl: vendor.instagramUrl,
        portfolioUrls: [...vendor.portfolioUrls],
        languages: [...vendor.languages],
        isFeatured: vendor.isFeatured,
        isActive: true,
      },
      create: {
        name: vendor.name,
        slug: vendor.slug,
        category: vendor.category,
        city: vendor.city,
        area: vendor.area,
        budgetBand: vendor.budgetBand,
        startingPriceInr: vendor.startingPriceInr,
        shortBio: vendor.shortBio,
        description: vendor.description,
        phone: vendor.phone,
        email: vendor.email,
        websiteUrl: vendor.websiteUrl,
        instagramUrl: vendor.instagramUrl,
        portfolioUrls: [...vendor.portfolioUrls],
        languages: [...vendor.languages],
        isFeatured: vendor.isFeatured,
        isActive: true,
      },
    });
  }

  return CURATED_VENDORS.length;
}
