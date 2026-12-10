import { whatsappCloudConfigured } from "@/lib/whatsapp";

function maskSecret(value: string | undefined) {
  if (!value) return null;
  if (value.length <= 6) return "••••••";
  return `${value.slice(0, 3)}…${value.slice(-3)}`;
}

export type WhatsAppOpsStatus = {
  cloudConfigured: boolean;
  hint: string;
  tokenPresent: boolean;
  phoneNumberIdPresent: boolean;
  maskedPhoneNumberId: string | null;
  checklist: Array<{ id: string; label: string; done: boolean }>;
};

export function whatsappOpsStatus(): WhatsAppOpsStatus {
  const tokenPresent = Boolean(process.env.WHATSAPP_TOKEN?.trim());
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const phoneNumberIdPresent = Boolean(phoneNumberId);
  const cloudConfigured = whatsappCloudConfigured();

  return {
    cloudConfigured,
    hint: cloudConfigured
      ? "Cloud API ready — event digests can send to a phone number."
      : "Cloud API off — hosts can still Copy / open wa.me. Add WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID to enable sends.",
    tokenPresent,
    phoneNumberIdPresent,
    maskedPhoneNumberId: maskSecret(phoneNumberId),
    checklist: [
      {
        id: "meta-app",
        label: "Create a Meta WhatsApp Business app and get a permanent token",
        done: tokenPresent,
      },
      {
        id: "token",
        label: "Set WHATSAPP_TOKEN in the deployment environment",
        done: tokenPresent,
      },
      {
        id: "phone-id",
        label: "Set WHATSAPP_PHONE_NUMBER_ID for your sending number",
        done: phoneNumberIdPresent,
      },
      {
        id: "redeploy",
        label: "Redeploy after env changes so the app can see the new values",
        done: cloudConfigured,
      },
    ],
  };
}
