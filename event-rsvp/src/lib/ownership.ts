import { prisma } from "@/lib/prisma";

export async function requireOwnedEvent(eventId: string, userId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, hostId: userId },
    include: {
      ceremonies: { orderBy: { sortOrder: "asc" } },
      invite: true,
    },
  });

  if (!event) {
    throw new Error("Event not found");
  }

  return event;
}

export async function assertEventOwner(eventId: string, userId: string) {
  const count = await prisma.event.count({
    where: { id: eventId, hostId: userId },
  });
  if (count === 0) {
    throw new Error("Event not found");
  }
}
