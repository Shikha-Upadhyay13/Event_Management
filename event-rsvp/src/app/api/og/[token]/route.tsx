import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const THEMES: Record<
  string,
  { bg: string; accent: string; ink: string; soft: string }
> = {
  marigold: {
    bg: "#1c2430",
    accent: "#e0a45a",
    ink: "#fff8ec",
    soft: "#9aa7b5",
  },
  ink: {
    bg: "#111827",
    accent: "#d6d3d1",
    ink: "#f8fafc",
    soft: "#94a3b8",
  },
  jade: {
    bg: "#0b3d36",
    accent: "#7dcea0",
    ink: "#f3fff9",
    soft: "#a7c4bc",
  },
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const invite = await prisma.invite.findUnique({
    where: { publicToken: token },
    include: {
      event: {
        include: {
          ceremonies: { orderBy: { sortOrder: "asc" }, take: 5 },
        },
      },
    },
  });

  if (!invite) {
    return new Response("Not found", { status: 404 });
  }

  if (invite.posterImage && invite.posterImage.length > 0) {
    return new Response(Buffer.from(invite.posterImage), {
      headers: {
        "Content-Type": invite.posterMimeType || "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const theme = THEMES[invite.posterTheme] ?? THEMES.marigold;
  const subtitle =
    invite.event.coupleNames ||
    invite.message ||
    "Please reply with attendance and food preference";
  const ceremonyLine = invite.event.ceremonies.map((c) => c.label).join(" · ");

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: theme.bg,
          padding: "64px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div
            style={{
              color: theme.accent,
              fontSize: 28,
              letterSpacing: 6,
              textTransform: "uppercase",
            }}
          >
            GatherCount
          </div>
          <div
            style={{
              color: theme.ink,
              fontSize: 64,
              lineHeight: 1.1,
              maxWidth: 980,
            }}
          >
            {invite.event.title}
          </div>
          <div style={{ color: theme.soft, fontSize: 28, maxWidth: 900 }}>
            {subtitle}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ color: theme.accent, fontSize: 24 }}>
            {ceremonyLine || "Wedding celebrations"}
          </div>
          <div style={{ color: theme.soft, fontSize: 22 }}>
            {invite.event.city ? `${invite.event.city} · ` : ""}
            Open the link and reply for your household
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
