import type { PrismaClient, VendorCategory } from "@prisma/client";
import { CURATED_VENDORS } from "./vendor-data";

function avatarFor(slug: string, category: VendorCategory) {
  const backgrounds: Record<VendorCategory, string> = {
    PHOTOGRAPHY: "e4f3ef,d5c9b4",
    VIDEOGRAPHY: "dbe7ef,c5d5d0",
    CATERING: "f3e6d2,e4f3ef",
    DECOR: "e8f0e4,efe8da",
    MUSIC_DJ: "e2ebe8,d5c9b4",
    MAKEUP: "f3e4ea,efe8da",
    MEHENDI_ARTIST: "f0e4d2,e8f0e4",
    VENUE: "dceee8,efe8da",
    PLANNER: "e2ebe8,d5c9b4",
    OTHER: "e8ebef,efe8da",
  };
  const backgroundColor = backgrounds[category] ?? "e4f3ef,efe8da";
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(slug)}&backgroundColor=${backgroundColor}&radius=50`;
}

export async function upsertCuratedVendors(client: PrismaClient) {
  for (const vendor of CURATED_VENDORS) {
    const avatarUrl = avatarFor(vendor.slug, vendor.category);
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
        avatarUrl,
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
        avatarUrl,
        portfolioUrls: [...vendor.portfolioUrls],
        languages: [...vendor.languages],
        isFeatured: vendor.isFeatured,
        isActive: true,
      },
    });
  }

  return CURATED_VENDORS.length;
}
