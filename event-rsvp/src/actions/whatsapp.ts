"use server";

import { z } from "zod";
import { auth } from "@/auth";
import { friendlyDbError } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import {
  sendWhatsAppCloudText,
  whatsappCloudConfigured,
} from "@/lib/whatsapp";

type ActionState = { error?: string; ok?: boolean; message?: string } | null;

const testSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(8)
    .max(20)
    .regex(/^[+0-9\s-]+$/, "Use digits with country code"),
});

export async function testWhatsAppConnectionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Please sign in again." };
    }

    if (!whatsappCloudConfigured()) {
      return {
        error:
          "WhatsApp Cloud API is not configured. Add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID, then redeploy.",
      };
    }

    const parsed = testSchema.safeParse({
      phone: formData.get("phone"),
    });
    if (!parsed.success) {
      return { error: "Enter a phone number with country code." };
    }

    const limited = rateLimit(
      `whatsapp-test:${session.user.id}`,
      3,
      10 * 60 * 1000,
    );
    if (!limited.ok) {
      return {
        error: "Too many test sends. Wait a few minutes and try again.",
      };
    }

    const result = await sendWhatsAppCloudText({
      toPhone: parsed.data.phone,
      body: "GatherCount WhatsApp Cloud test — connection looks good. You can send reply digests from an event workspace.",
    });

    if (!result.ok) {
      return { error: result.error };
    }

    return {
      ok: true,
      message: "Test message sent. Check WhatsApp on that number.",
    };
  } catch (error) {
    return {
      error: friendlyDbError(
        error,
        "Could not send the WhatsApp test. Try again.",
      ),
    };
  }
}
