import { PrismaClient } from "@prisma/client";
import { upsertCuratedVendors } from "./upsert-vendors";

const prisma = new PrismaClient();

async function main() {
  const count = await upsertCuratedVendors(prisma);
  console.log(`Upserted ${count} curated Delhi vendors.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
