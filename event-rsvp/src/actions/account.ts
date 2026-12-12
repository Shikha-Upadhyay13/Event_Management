"use server";

import { z } from "zod";
import { auth, signOut } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { verifyBackupCode, verifyTotpCode } from "@/lib/totp";

type ActionState = { error?: string; ok?: boolean } | null;

const deleteSchema = z.object({
  confirmEmail: z.string().trim().email().max(120),
  acknowledge: z.literal("yes"),
  code: z.string().trim().max(32).optional().or(z.literal("")),
});

export async function deleteHostAccountAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
      return { error: "Please sign in again." };
    }

    const limited = rateLimit(
      `account-delete:${session.user.id}`,
      5,
      15 * 60 * 1000,
    );
    if (!limited.ok) {
      return { error: "Too many attempts. Wait a few minutes and try again." };
    }

    const parsed = deleteSchema.safeParse({
      confirmEmail: formData.get("confirmEmail"),
      acknowledge: formData.get("acknowledge"),
      code: formData.get("code") ?? "",
    });
    if (!parsed.success) {
      return {
        error:
          "Type your account email and confirm you understand this cannot be undone.",
      };
    }

    if (
      parsed.data.confirmEmail.toLowerCase() !==
      session.user.email.toLowerCase()
    ) {
      return { error: "Email confirmation does not match this account." };
    }

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          email: true,
          twoFactorEnabled: true,
          twoFactorSecret: true,
          twoFactorBackupCodes: true,
        },
      }),
    );

    if (!user) {
      return { error: "Account not found." };
    }

    if (user.twoFactorEnabled) {
      const code = parsed.data.code?.trim() ?? "";
      if (!code) {
        return { error: "Enter an authenticator or backup code to delete." };
      }
      if (!user.twoFactorSecret) {
        return { error: "2FA is misconfigured. Contact support." };
      }
      const totpOk = /^\d{6}$/.test(code)
        ? verifyTotpCode(user.twoFactorSecret, code)
        : false;
      const backup = totpOk
        ? null
        : verifyBackupCode(code, user.twoFactorBackupCodes);
      if (!totpOk && !backup?.ok) {
        return { error: "Enter a valid authenticator or backup code." };
      }
    }

    const email = user.email;

    await withDbRetry(() =>
      prisma.$transaction([
        prisma.verificationToken.deleteMany({
          where: { identifier: email },
        }),
        prisma.user.delete({
          where: { id: user.id },
        }),
      ]),
    );

    await signOut({ redirectTo: "/" });
    return { ok: true };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    return {
      error: friendlyDbError(
        error,
        "Could not delete the account. Try again.",
      ),
    };
  }
}
