import { Resend } from "resend";
import { getAccountHostPreferences } from "@/actions/preferences";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

export type SecurityAlertResult =
  | { ok: true; skipped?: boolean; reason?: string }
  | { ok: false; error: string };

/**
 * Best-effort security email. Never throws — callers should not fail
 * the primary action if mail delivery fails.
 */
export async function sendSecurityAlertEmail(input: {
  userId: string;
  subject: string;
  text: string;
}): Promise<SecurityAlertResult> {
  try {
    if (!process.env.AUTH_RESEND_KEY) {
      return { ok: true, skipped: true, reason: "resend_not_configured" };
    }

    const prefs = await getAccountHostPreferences(input.userId);
    if (prefs && !prefs.emailSecurityAlerts) {
      return { ok: true, skipped: true, reason: "alerts_disabled" };
    }

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: input.userId },
        select: { email: true },
      }),
    );
    if (!user?.email) {
      return { ok: true, skipped: true, reason: "no_email" };
    }

    const resend = new Resend(process.env.AUTH_RESEND_KEY);
    const from =
      process.env.EMAIL_FROM ?? "GatherCount <onboarding@resend.dev>";

    await resend.emails.send({
      from,
      to: user.email,
      subject: input.subject,
      text: input.text,
    });

    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "send_failed";
    return { ok: false, error: message.slice(0, 180) };
  }
}
