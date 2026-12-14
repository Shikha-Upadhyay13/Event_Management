"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import {
  defaultHostPreferences,
  parseHostPreferences,
  preferencesHaveTheme,
  type HostPreferences,
} from "@/lib/host-preferences";
import { prisma } from "@/lib/prisma";

const preferencesSchema = z.object({
  emailDigestReplies: z.boolean(),
  emailSecurityAlerts: z.boolean(),
  assistantTips: z.boolean(),
  compactSidebar: z.boolean(),
  digestPhone: z.string().trim().max(20),
  theme: z.enum(["system", "light", "dark"]),
});

export type AccountHostPreferences = {
  preferences: HostPreferences;
  hasTheme: boolean;
};

export async function getAccountHostPreferences(
  userId: string,
): Promise<HostPreferences | null> {
  const result = await getAccountHostPreferencesDetail(userId);
  return result?.preferences ?? null;
}

export async function getAccountHostPreferencesDetail(
  userId: string,
): Promise<AccountHostPreferences | null> {
  const user = await withDbRetry(() =>
    prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    }),
  );
  if (!user || user.preferences == null) {
    return null;
  }
  return {
    preferences: parseHostPreferences(user.preferences),
    hasTheme: preferencesHaveTheme(user.preferences),
  };
}

export async function updateHostPreferencesAction(
  prefs: HostPreferences,
): Promise<{ error?: string; ok?: boolean; preferences?: HostPreferences }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    const parsed = preferencesSchema.safeParse(prefs);
    if (!parsed.success) {
      return { error: "Could not save those preferences." };
    }

    const next: HostPreferences = {
      ...defaultHostPreferences,
      ...parsed.data,
    };

    await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: { preferences: next },
      }),
    );

    revalidatePath("/settings");
    return { ok: true, preferences: next };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not save preferences. Try again."),
    };
  }
}
