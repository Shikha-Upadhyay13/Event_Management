"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth, unstable_update } from "@/auth";
import { friendlyDbError, withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { sendSecurityAlertEmail } from "@/lib/security-email";
import {
  generateBackupCodes,
  generateTotpSecret,
  hashBackupCode,
  totpQrDataUrl,
  verifyBackupCode,
  verifyTotpCode,
} from "@/lib/totp";

const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit authenticator code.");

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return null;
  }
  return session;
}

export async function startTwoFactorSetupAction() {
  try {
    const session = await requireUser();
    if (!session?.user?.id || !session.user.email) {
      return { error: "Please sign in again." };
    }

    const { secret, uri } = generateTotpSecret(session.user.email);
    await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorSecret: secret,
          twoFactorEnabled: false,
        },
      }),
    );

    const qrDataUrl = await totpQrDataUrl(uri);
    return {
      ok: true as const,
      secret,
      qrDataUrl,
    };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not start 2FA setup. Try again."),
    };
  }
}

export async function confirmTwoFactorSetupAction(
  _prev: { error?: string; ok?: boolean; backupCodes?: string[] } | null,
  formData: FormData,
) {
  try {
    const session = await requireUser();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    const parsed = codeSchema.safeParse(formData.get("code"));
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid code." };
    }

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { twoFactorSecret: true },
      }),
    );

    if (!user?.twoFactorSecret) {
      return { error: "Start 2FA setup again." };
    }

    if (!verifyTotpCode(user.twoFactorSecret, parsed.data)) {
      return { error: "That code didn’t match. Try the latest one from your app." };
    }

    const backupCodes = generateBackupCodes();
    await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: true,
          twoFactorBackupCodes: backupCodes.map(hashBackupCode),
        },
      }),
    );

    await unstable_update({
      twoFactorVerified: true,
    });

    await sendSecurityAlertEmail({
      userId: session.user.id,
      subject: "Two-factor authentication enabled — GatherCount",
      text: [
        "Two-factor authentication was just enabled on your GatherCount account.",
        "",
        "If you did this, you can ignore this email.",
        "If you did not, sign in, disable 2FA if needed, and secure your inbox.",
      ].join("\n"),
    });

    revalidatePath("/settings");
    return { ok: true, backupCodes };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not enable 2FA. Try again."),
    };
  }
}

export async function disableTwoFactorAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  try {
    const session = await requireUser();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    const code = String(formData.get("code") ?? "").trim();
    if (!code) {
      return { error: "Enter an authenticator or backup code." };
    }

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          twoFactorSecret: true,
          twoFactorEnabled: true,
          twoFactorBackupCodes: true,
        },
      }),
    );

    if (!user?.twoFactorEnabled || !user.twoFactorSecret) {
      return { error: "2FA is not enabled." };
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

    await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
          twoFactorBackupCodes: [],
        },
      }),
    );

    await unstable_update({
      twoFactorVerified: true,
    });

    await sendSecurityAlertEmail({
      userId: session.user.id,
      subject: "Two-factor authentication disabled — GatherCount",
      text: [
        "Two-factor authentication was just turned off on your GatherCount account.",
        "",
        "If you did this, you can ignore this email.",
        "If you did not, sign in immediately and re-enable 2FA.",
      ].join("\n"),
    });

    revalidatePath("/settings");
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not disable 2FA. Try again."),
    };
  }
}

export async function verifyTwoFactorLoginAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    const code = String(formData.get("code") ?? "").trim();
    if (!code) {
      return { error: "Enter your authenticator or backup code." };
    }

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          twoFactorEnabled: true,
          twoFactorSecret: true,
          twoFactorBackupCodes: true,
        },
      }),
    );

    if (!user?.twoFactorEnabled || !user.twoFactorSecret) {
      await unstable_update({ twoFactorVerified: true });
      return { ok: true };
    }

    const totpOk = /^\d{6}$/.test(code)
      ? verifyTotpCode(user.twoFactorSecret, code)
      : false;

    if (totpOk) {
      await unstable_update({ twoFactorVerified: true });
      return { ok: true };
    }

    const backup = verifyBackupCode(code, user.twoFactorBackupCodes);
    if (!backup.ok) {
      return { error: "Invalid code. Try again." };
    }

    await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: { twoFactorBackupCodes: backup.remaining },
      }),
    );
    await unstable_update({ twoFactorVerified: true });
    return { ok: true };
  } catch (error) {
    return {
      error: friendlyDbError(error, "Could not verify 2FA. Try again."),
    };
  }
}
