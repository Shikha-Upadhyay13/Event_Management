import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RsvpForm } from "@/components/guest/rsvp-form";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/utils";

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
  const og = absoluteUrl(`/api/og/${token}`);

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

  const posterUrl = absoluteUrl(`/api/og/${token}`);

  return (
    <div className="mx-auto max-w-xl space-y-6 pb-16">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={posterUrl}
        alt={`Invitation for ${invite.event.title}`}
        className="w-full rounded-2xl border border-[var(--border)]"
      />

      {!invite.isActive ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <h1 className="font-[family-name:var(--font-display)] text-2xl">
            Replies are closed
          </h1>
          <p className="mt-2 text-[var(--muted)]">
            Please contact the hosts directly if your plans changed.
          </p>
        </div>
      ) : (
        <>
          <div className="text-center">
            <h1 className="font-[family-name:var(--font-display)] text-3xl">
              {invite.event.title}
            </h1>
            {invite.message && (
              <p className="mt-2 text-[var(--muted)]">{invite.message}</p>
            )}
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
