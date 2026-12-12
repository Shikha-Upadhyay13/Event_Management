export function transferHostError(input: {
  actorId: string;
  hostId: string;
  targetUserId: string;
  targetRole: "OWNER" | "EDITOR" | "VIEWER";
}): string | null {
  if (input.actorId !== input.hostId) {
    return "Only the primary host can transfer ownership.";
  }
  if (input.targetUserId === input.hostId) {
    return "That person is already the primary host.";
  }
  if (input.targetRole === "VIEWER") {
    return "Promote them to editor or owner before transferring.";
  }
  return null;
}
