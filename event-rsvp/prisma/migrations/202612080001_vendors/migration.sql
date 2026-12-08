-- CreateEnum
CREATE TYPE "VendorCategory" AS ENUM ('PHOTOGRAPHY', 'VIDEOGRAPHY', 'CATERING', 'DECOR', 'MUSIC_DJ', 'MAKEUP', 'MEHENDI_ARTIST', 'VENUE', 'PLANNER', 'OTHER');

-- CreateEnum
CREATE TYPE "BudgetBand" AS ENUM ('VALUE', 'MID', 'PREMIUM', 'LUXURY');

-- CreateTable
CREATE TABLE "Vendor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "VendorCategory" NOT NULL,
    "city" TEXT NOT NULL,
    "area" TEXT,
    "budgetBand" "BudgetBand" NOT NULL,
    "startingPriceInr" INTEGER,
    "shortBio" TEXT NOT NULL,
    "description" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "websiteUrl" TEXT,
    "instagramUrl" TEXT,
    "portfolioUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vendor_slug_key" ON "Vendor"("slug");

-- CreateIndex
CREATE INDEX "Vendor_city_category_idx" ON "Vendor"("city", "category");

-- CreateIndex
CREATE INDEX "Vendor_budgetBand_idx" ON "Vendor"("budgetBand");

-- CreateIndex
CREATE INDEX "Vendor_isActive_isFeatured_idx" ON "Vendor"("isActive", "isFeatured");
