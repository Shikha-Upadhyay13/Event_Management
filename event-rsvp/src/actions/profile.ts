"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth, unstable_update } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export async function updateHostProfileAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    const parsed = profileSchema.safeParse({
      name: formData.get("name"),
    });
    if (!parsed.success) {
      return { error: "Enter a display name (1–80 characters)." };
    }

    const user = await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: { name: parsed.data.name },
      }),
    );

    await unstable_update({
      user: {
        name: user.name,
      },
    });

    revalidatePath("/settings");
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not update profile. Try again."),
    };
  }
}
