import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { CeremonyEditor } from "@/components/host/ceremony-editor";
import { CateringPanel } from "@/components/host/catering-panel";
import { Button } from "@/components/ui/button";
import { getEventCatering } from "@/lib/catering-query";
import { absoluteUrl } from "@/lib/utils";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { id } = await params;
  const catering = await getEventCatering(id);
  if (!catering || catering.event.hostId !== session.user.id) {
    notFound();
  }

  const { event, summaries, responseCount } = catering;
  const inviteUrl = event.invite
    ? absoluteUrl(`/i/${event.invite.publicToken}`)
    : null;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">
            <Link href="/dashboard" className="hover:underline">
              Dashboard
            </Link>{" "}
            / Event
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl">
            {event.title}
          </h1>
          <p className="text-[var(--muted)]">
            {[event.coupleNames, event.city].filter(Boolean).join(" · ") ||
              "Add couple names and city on the invite page"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/events/${event.id}/invite`}>Edit invite</Link>
          </Button>
          {inviteUrl && (
            <Button asChild>
              <a href={inviteUrl} target="_blank" rel="noreferrer">
                Open guest link
              </a>
            </Button>
          )}
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">
          Ceremonies
        </h2>
        <CeremonyEditor eventId={event.id} ceremonies={event.ceremonies} />
      </section>

      <section>
        <CateringPanel
          eventId={event.id}
          bufferPercent={event.bufferPercent}
          summaries={summaries}
          responseCount={responseCount}
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">
          Household replies
        </h2>
        {(event.invite?.responses.length ?? 0) === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No replies yet. Share the invite link on WhatsApp.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {event.invite?.responses.map((response) => (
              <li key={response.id} className="px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{response.respondentName}</span>
                  <span className="text-[var(--muted)]">
                    {response.partySize}{" "}
                    {response.partySize === 1 ? "person" : "people"}
                  </span>
                </div>
                <p className="mt-1 text-[var(--muted)]">
                  {response.attendances
                    .map((a) => {
                      const ceremony = event.ceremonies.find(
                        (c) => c.id === a.ceremonyId,
                      );
                      return `${ceremony?.label ?? "Ceremony"}: ${a.attending}${
                        a.mealPreference ? ` (${a.mealPreference})` : ""
                      }`;
                    })
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
