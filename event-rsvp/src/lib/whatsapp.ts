import { normalizePhoneDigits } from "@/lib/phone";

export function whatsappCloudConfigured() {
  return Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
  );
}

export function toWhatsAppDigits(phone: string) {
  return normalizePhoneDigits(phone);
}

export function waMeLink(text: string, phone?: string | null) {
  const encoded = encodeURIComponent(text);
  const digits = phone ? toWhatsAppDigits(phone) : "";
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

/**
 * Optional WhatsApp Cloud API text send.
 * Requires a Meta WhatsApp Business app + approved number.
 */
export async function sendWhatsAppCloudText(input: {
  toPhone: string;
  body: string;
}) {
  if (!whatsappCloudConfigured()) {
    return {
      ok: false as const,
      error:
        "WhatsApp Cloud API is not configured. Add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID.",
    };
  }

  const to = toWhatsAppDigits(input.toPhone);
  if (to.length < 10) {
    return { ok: false as const, error: "Enter a valid phone with country code." };
  }

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const response = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: false, body: input.body.slice(0, 4000) },
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    return {
      ok: false as const,
      error:
        detail.slice(0, 180) ||
        "WhatsApp Cloud API rejected the message. Check token and phone number id.",
    };
  }

  return { ok: true as const };
}
