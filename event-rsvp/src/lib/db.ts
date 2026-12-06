import { prisma } from "@/lib/prisma";

function isTransientDbError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes("Can't reach database server") ||
    message.includes("Connection reset") ||
    message.includes("Connection closed") ||
    message.includes("kind: Closed") ||
    message.includes("P1001") ||
    message.includes("P1017") ||
    message.includes("Timed out fetching a new connection") ||
    message.includes("Server has closed the connection")
  );
}

/** Retries once or twice after Neon cold-start / dropped pooler connections. */
export async function withDbRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isTransientDbError(error) || attempt === retries) {
        throw error;
      }
      await prisma.$disconnect().catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError;
}

export function friendlyDbError(error: unknown, fallback: string) {
  if (isTransientDbError(error)) {
    return "Database is waking up. Wait a second and try again.";
  }
  return fallback;
}
