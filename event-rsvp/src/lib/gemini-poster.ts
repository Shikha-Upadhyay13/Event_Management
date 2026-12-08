import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

type GeminiInlineData = {
  mimeType?: string;
  data?: string;
};

function themeHint(theme: string) {
  switch (theme) {
    case "jade":
      return "deep jade green and soft mint accents";
    case "ink":
      return "charcoal ink with cool stone accents";
    default:
      return "warm marigold gold and deep navy";
  }
}

export async function generateInvitePosterPng(input: {
  title: string;
  coupleNames: string | null;
  city: string | null;
  message: string | null;
  posterTheme: string;
  ceremonies: string[];
}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model =
    process.env.GEMINI_IMAGE_MODEL ?? "gemini-2.0-flash-preview-image-generation";
  const prompt = [
    "Create a elegant digital wedding invitation poster, landscape 1200x630.",
    "No QR codes, no fake logos, no tiny unreadable text.",
    `Color mood: ${themeHint(input.posterTheme)}.`,
    `Event title text: "${input.title}".`,
    input.coupleNames ? `Couple: ${input.coupleNames}.` : null,
    input.city ? `City: ${input.city}.` : null,
    input.ceremonies.length
      ? `Ceremonies: ${input.ceremonies.join(", ")}.`
      : null,
    input.message ? `Invite note: ${input.message}` : null,
    "Indian wedding tasteful aesthetic, clean typography, premium print feel.",
  ]
    .filter(Boolean)
    .join(" ");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Gemini poster failed (${response.status}): ${detail.slice(0, 280)}`,
    );
  }

  const json = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ inlineData?: GeminiInlineData; text?: string }> };
    }>;
  };

  const parts = json.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((part) => part.inlineData?.data);
  if (!imagePart?.inlineData?.data) {
    throw new Error("Gemini returned no image. Try again or keep the default poster.");
  }

  const mime = imagePart.inlineData.mimeType ?? "image/png";
  const buffer = Buffer.from(imagePart.inlineData.data, "base64");
  return { mime, buffer };
}

export async function saveInvitePoster(eventId: string, userId: string) {
  const event = await withDbRetry(() =>
    prisma.event.findFirst({
      where: {
        id: eventId,
        OR: [{ hostId: userId }, { members: { some: { userId } } }],
      },
      include: {
        invite: true,
        ceremonies: { orderBy: { sortOrder: "asc" }, take: 5 },
      },
    }),
  );

  if (!event?.invite) {
    throw new Error("Invite not found");
  }

  const generated = await generateInvitePosterPng({
    title: event.title,
    coupleNames: event.coupleNames,
    city: event.city,
    message: event.invite.message,
    posterTheme: event.invite.posterTheme,
    ceremonies: event.ceremonies.map((c) => c.label),
  });

  await withDbRetry(() =>
    prisma.invite.update({
      where: { eventId },
      data: {
        posterImage: generated.buffer,
        posterMimeType: generated.mime,
      },
    }),
  );

  return { ok: true as const };
}
