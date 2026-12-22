import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePoster } from "@/components/guest/invite-poster";
import { RsvpForm } from "@/components/guest/rsvp-form";
import { effectiveMaxPartySize } from "@/lib/party-size";
import { prisma } from "@/lib/prisma";
import { isReplyDeadlinePassed, replyDeadlineLabel } from "@/lib/reply-deadline";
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
  const deadlinePassed = isReplyDeadlinePassed(invite.replyBy);
  const deadlineLabel = replyDeadlineLabel(invite.replyBy);
  const repliesOpen = invite.isActive && !deadlinePassed;

  return (
    <div className="space-y-6">
      <InvitePoster
        src={posterUrl}
        alt={`Invitation for ${invite.event.title}`}
      />

      {!repliesOpen ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <h1 className="font-[family-name:var(--font-display)] text-2xl">
            Replies are closed
          </h1>
          {invite.isActive && deadlineLabel ? (
            <p className="mt-2 text-[var(--muted)]">
              The reply deadline was {deadlineLabel}.
            </p>
          ) : null}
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
            {deadlineLabel ? (
              <p className="mt-2 text-sm font-medium text-[var(--accent-hover)]">
                Please reply by {deadlineLabel}
              </p>
            ) : null}
          </div>
          <RsvpForm
            token={token}
            eventTitle={invite.event.title}
            maxPartySize={effectiveMaxPartySize(invite.maxPartySize)}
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
