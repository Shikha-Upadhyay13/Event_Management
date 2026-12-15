import { toWhatsAppDigits, waMeLink } from "@/lib/whatsapp";

export function guestNudgeMessage(input: {
  respondentName: string;
  eventTitle: string;
  inviteUrl?: string | null;
}) {
  const name = input.respondentName.trim() || "there";
  const base = `Hi ${name}, quick check-in for ${input.eventTitle}.`;
  if (input.inviteUrl?.trim()) {
    return `${base} If anything changed for your household, you can update the reply here: ${input.inviteUrl.trim()}`;
  }
  return `${base} Reply here if your plans or meal preference changed.`;
}

export function guestWhatsAppNudgeHref(input: {
  phone: string | null | undefined;
  respondentName: string;
  eventTitle: string;
  inviteUrl?: string | null;
}) {
  if (!input.phone?.trim()) return null;
  if (toWhatsAppDigits(input.phone).length < 10) return null;
  return waMeLink(
    guestNudgeMessage({
      respondentName: input.respondentName,
      eventTitle: input.eventTitle,
      inviteUrl: input.inviteUrl,
    }),
    input.phone,
  );
}
