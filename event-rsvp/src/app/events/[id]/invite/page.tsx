import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { InviteEditor } from "@/components/host/invite-editor";
import { requireOwnedEvent } from "@/lib/ownership";
import { absoluteUrl } from "@/lib/utils";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { id } = await params;
  let event;
  try {
    event = await requireOwnedEvent(id, session.user.id);
  } catch {
    notFound();
  }

  if (!event.invite) {
    notFound();
  }

  const posterUrl = absoluteUrl(`/api/og/${event.invite.publicToken}`);

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-2">
      <div>
        <p className="text-sm text-[var(--muted)]">
          <Link href={`/events/${event.id}`} className="hover:underline">
            Back to event
          </Link>
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl">
          Invite & poster
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Guests open the link, see the poster, then answer for the household.
        </p>
        <div className="mt-6">
          <InviteEditor
            eventId={event.id}
            message={event.invite.message ?? ""}
            posterTheme={event.invite.posterTheme}
            isActive={event.invite.isActive}
            publicToken={event.invite.publicToken}
            title={event.title}
            inviteUrl={absoluteUrl(`/i/${event.invite.publicToken}`)}
          />
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm text-[var(--muted)]">Poster preview</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={posterUrl}
          alt={`Invite poster for ${event.title}`}
          className="w-full rounded-2xl border border-[var(--border)]"
        />
      </div>
    </div>
  );
}
