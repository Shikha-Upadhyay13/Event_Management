import {
  AttendanceStatus,
  CeremonyType,
  EventStatus,
  MealPreference,
  PrismaClient,
} from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { createPublicToken } from "../src/lib/tokens";

const prisma = new PrismaClient();

async function main() {
  const demoPassword = process.env.SEED_HOST_PASSWORD || "demo-host-local";
  const passwordHash = await hashPassword(demoPassword);
  const host = await prisma.user.upsert({
    where: { email: "demo.host@gathercount.local" },
    update: {
      username: "demo",
      passwordHash,
    },
    create: {
      email: "demo.host@gathercount.local",
      username: "demo",
      passwordHash,
      name: "Demo Host",
      emailVerified: new Date(),
    },
  });

  await prisma.event.deleteMany({
    where: { hostId: host.id, title: "Ananya & Rohan Wedding (Demo)" },
  });

  const startsOn = new Date();
  startsOn.setDate(startsOn.getDate() + 45);

  const event = await prisma.event.create({
    data: {
      hostId: host.id,
      title: "Ananya & Rohan Wedding (Demo)",
      coupleNames: "Ananya & Rohan",
      city: "Delhi",
      startsOn,
      status: EventStatus.ACTIVE,
      bufferPercent: 7,
      ceremonies: {
        create: [
          {
            type: CeremonyType.HALDI,
            label: "Haldi",
            sortOrder: 0,
            venue: "Bride’s home",
          },
          {
            type: CeremonyType.MEHENDI,
            label: "Mehendi",
            sortOrder: 1,
            venue: "Garden lawn",
          },
          {
            type: CeremonyType.SANGEET,
            label: "Sangeet",
            sortOrder: 2,
            venue: "Banquet hall",
          },
          {
            type: CeremonyType.WEDDING,
            label: "Wedding",
            sortOrder: 3,
            venue: "Temple / mandap",
          },
          {
            type: CeremonyType.RECEPTION,
            label: "Reception",
            sortOrder: 4,
            venue: "Hotel ballroom",
          },
        ],
      },
      invite: {
        create: {
          publicToken: createPublicToken(),
          posterTheme: "marigold",
          message:
            "With great joy we invite you to celebrate with us. Please tell us who is coming and what your household prefers to eat.",
          isActive: true,
        },
      },
    },
    include: { ceremonies: true, invite: true },
  });

  const reception = event.ceremonies.find((c) => c.type === CeremonyType.RECEPTION)!;
  const wedding = event.ceremonies.find((c) => c.type === CeremonyType.WEDDING)!;
  const sangeet = event.ceremonies.find((c) => c.type === CeremonyType.SANGEET)!;

  await prisma.guestResponse.create({
    data: {
      inviteId: event.invite!.id,
      respondentName: "Priya Sharma",
      phone: "+919800000001",
      partySize: 4,
      attendances: {
        create: [
          {
            ceremonyId: sangeet.id,
            attending: AttendanceStatus.YES,
            mealPreference: MealPreference.VEG,
          },
          {
            ceremonyId: wedding.id,
            attending: AttendanceStatus.YES,
            mealPreference: MealPreference.VEG,
          },
          {
            ceremonyId: reception.id,
            attending: AttendanceStatus.YES,
            mealPreference: MealPreference.NON_VEG,
          },
        ],
      },
    },
  });

  const { upsertCuratedVendors } = await import("./upsert-vendors");
  const vendorCount = await upsertCuratedVendors(prisma);

  console.log("Seeded demo host:", host.email, "(username: demo)");
  console.log("Seeded event:", event.id);
  console.log("Guest invite path: /i/" + event.invite!.publicToken);
  console.log("Seeded curated vendors:", vendorCount);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
