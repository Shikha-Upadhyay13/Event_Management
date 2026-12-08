import { whatsappCloudConfigured } from "@/lib/whatsapp";

export function whatsappOpsStatus() {
  return {
    cloudConfigured: whatsappCloudConfigured(),
    hint: whatsappCloudConfigured()
      ? "Cloud API ready — you can send digests to a phone number."
      : "Cloud API off — use Copy / wa.me share. Add WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID to enable sends.",
  };
}
