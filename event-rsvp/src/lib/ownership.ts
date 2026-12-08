import { EventMemberRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const ROLE_RANK: Record<EventMemberRole, number> = {
  VIEWER: 1,
  EDITOR: 2,
  OWNER: 3,
};

export function roleAtLeast(
  role: EventMemberRole,
  minimum: EventMemberRole,
) {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export async function getEventAccess(eventId: string, userId: string) {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      OR: [{ hostId: userId }, { members: { some: { userId } } }],
    },
    include: {
      ceremonies: { orderBy: { sortOrder: "asc" } },
      invite: true,
      members: {
        where: { userId },
        take: 1,
      },
    },
  });

  if (!event) {
    return null;
  }

  const membership = event.members[0];
  const role: EventMemberRole =
    membership?.role ??
    (event.hostId === userId ? EventMemberRole.OWNER : EventMemberRole.VIEWER);

  return { event, role };
}

export async function requireEventAccess(
  eventId: string,
  userId: string,
  minimum: EventMemberRole = EventMemberRole.VIEWER,
) {
  const access = await getEventAccess(eventId, userId);
  if (!access || !roleAtLeast(access.role, minimum)) {
    throw new Error("Event not found");
  }
  return access;
}

/** @deprecated prefer requireEventAccess — kept for call-site compatibility */
export async function requireOwnedEvent(eventId: string, userId: string) {
  const access = await requireEventAccess(
    eventId,
    userId,
    EventMemberRole.EDITOR,
  );
  return access.event;
}

/** True owner or OWNER role member. */
export async function assertEventOwner(eventId: string, userId: string) {
  await requireEventAccess(eventId, userId, EventMemberRole.OWNER);
}

export async function assertEventEditor(eventId: string, userId: string) {
  await requireEventAccess(eventId, userId, EventMemberRole.EDITOR);
}

export async function assertEventViewer(eventId: string, userId: string) {
  await requireEventAccess(eventId, userId, EventMemberRole.VIEWER);
}

export function accessibleEventsWhere(userId: string) {
  return {
    OR: [{ hostId: userId }, { members: { some: { userId } } }],
  };
}
