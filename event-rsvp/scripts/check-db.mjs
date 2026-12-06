import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL || "";
console.log(
  "DATABASE_URL set:",
  Boolean(url),
  "host:",
  url.match(/@([^/]+)/)?.[1] ?? "missing",
);

const prisma = new PrismaClient();
try {
  const rows = await prisma.$queryRawUnsafe("SELECT 1 as ok");
  const users = await prisma.user.count();
  const events = await prisma.event.count();
  console.log("DB OK", rows, "users", users, "events", events);
} catch (e) {
  console.error("DB FAIL", e.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
