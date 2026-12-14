import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePoster } from "@/components/guest/invite-poster";
import { RsvpForm } from "@/components/guest/rsvp-form";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/absolute-url";

async function getInvite(token: string) {
  return prisma.invite.findUnique({
    where: { publicToken: token },
    include: {
      event: {
        include: {
          ceremonies: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const invite = await getInvite(token);
  if (!invite) {
    return { title: "Invite not found" };
  }

  const title = invite.event.title;
  const description =
    invite.message ||
    "Please reply with who is coming and what your household prefers to eat.";
  const og = await absoluteUrl(`/api/og/${token}`);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: og, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [og],
    },
  };
}

export default async function PublicInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await getInvite(token);
  if (!invite) {
    notFound();
  }

  const posterUrl = await absoluteUrl(`/api/og/${token}`);

  return (
    <div className="space-y-6">
      <InvitePoster
        src={posterUrl}
        alt={`Invitation for ${invite.event.title}`}
      />

      {!invite.isActive ? (
        <div className="gc-panel p-7 text-center">
          <p className="text-xs font-medium tracking-[0.14em] text-[var(--muted)] uppercase">
            Invite closed
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl tracking-tight">
            Replies are closed
          </h1>
          <p className="mt-2 text-[var(--muted)]">
            Please contact the hosts directly if your plans changed.
          </p>
        </div>
      ) : (
        <>
          <div className="gc-panel space-y-2 p-6 text-center">
            <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-hover)] uppercase">
              You&apos;re invited
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
              {invite.event.title}
            </h1>
            {invite.message ? (
              <p className="mx-auto max-w-md text-[var(--muted)]">
                {invite.message}
              </p>
            ) : null}
          </div>
          <RsvpForm
            token={token}
            ceremonies={invite.event.ceremonies.map((c) => ({
              id: c.id,
              label: c.label,
              venue: c.venue,
              startsAt: c.startsAt?.toISOString() ?? null,
            }))}
          />
        </>
      )}
    </div>
  );
}
