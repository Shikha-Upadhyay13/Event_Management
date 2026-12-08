import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { EventWorkspace } from "@/components/host/event-workspace";
import { getEventCatering } from "@/lib/catering-query";
import { absoluteUrl } from "@/lib/absolute-url";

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
    ? await absoluteUrl(`/i/${event.invite.publicToken}`)
    : null;
  const posterUrl = event.invite
    ? await absoluteUrl(`/api/og/${event.invite.publicToken}`)
    : null;

  return (
    <EventWorkspace
      event={{
        id: event.id,
        title: event.title,
        eventType: event.eventType,
        coupleNames: event.coupleNames,
        city: event.city,
        startsOn: event.startsOn,
        bufferPercent: event.bufferPercent,
        ceremonies: event.ceremonies,
        invite: event.invite
          ? {
              message: event.invite.message,
              posterTheme: event.invite.posterTheme,
              isActive: event.invite.isActive,
              publicToken: event.invite.publicToken,
            }
          : null,
      }}
      summaries={summaries}
      responseCount={responseCount}
      inviteUrl={inviteUrl}
      posterUrl={posterUrl}
      responses={
        event.invite?.responses.map((response) => ({
          id: response.id,
          respondentName: response.respondentName,
          partySize: response.partySize,
          attendances: response.attendances.map((a) => ({
            ceremonyId: a.ceremonyId,
            attending: a.attending,
            mealPreference: a.mealPreference,
          })),
        })) ?? []
      }
      emailConfigured={Boolean(process.env.AUTH_RESEND_KEY)}
      posterAiEnabled={Boolean(process.env.GEMINI_API_KEY)}
      hasAiPoster={Boolean(event.invite?.posterImage)}
    />
  );
}
