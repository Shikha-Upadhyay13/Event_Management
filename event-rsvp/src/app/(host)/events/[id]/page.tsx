import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { EventWorkspace } from "@/components/host/event-workspace";
import { getEventCatering } from "@/lib/catering-query";
import { absoluteUrl } from "@/lib/absolute-url";
import { getEventAccess, roleAtLeast } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { whatsappCloudConfigured } from "@/lib/whatsapp";
import { EventMemberRole } from "@prisma/client";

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
  const access = await getEventAccess(id, session.user.id);
  if (!access) {
    notFound();
  }

  const catering = await getEventCatering(id);
  if (!catering) {
    notFound();
  }

  const { event, summaries, allergies, responseCount } = catering;
  const members = await prisma.eventMember.findMany({
    where: { eventId: id },
    include: {
      user: { select: { id: true, email: true, name: true } },
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
  const vendorPins = await prisma.eventVendor.findMany({
    where: { eventId: id },
    include: {
      vendor: {
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          phone: true,
          city: true,
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const canEdit = roleAtLeast(access.role, EventMemberRole.EDITOR);
  const canManageTeam = roleAtLeast(access.role, EventMemberRole.OWNER);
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
        status: event.status,
        coupleNames: event.coupleNames,
        city: event.city,
        startsOn: event.startsOn,
        endsOn: event.endsOn,
        bufferPercent: event.bufferPercent,
        ceremonies: event.ceremonies,
        invite: event.invite
          ? {
              message: event.invite.message,
              posterTheme: event.invite.posterTheme,
              isActive: event.invite.isActive,
              replyBy: event.invite.replyBy,
              maxPartySize: event.invite.maxPartySize,
              publicToken: event.invite.publicToken,
            }
          : null,
      }}
      summaries={summaries}
      allergies={allergies}
      responseCount={responseCount}
      inviteUrl={inviteUrl}
      posterUrl={posterUrl}
      responses={
        event.invite?.responses.map((response) => ({
          id: response.id,
          respondentName: response.respondentName,
          phone: response.phone,
          partySize: response.partySize,
          updatedAt: response.updatedAt,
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
      members={members.map((member) => ({
        id: member.id,
        role: member.role,
        user: member.user,
      }))}
      currentUserId={session.user.id}
      hostId={event.hostId}
      canEdit={canEdit}
      canManageTeam={canManageTeam}
      whatsappCloudConfigured={whatsappCloudConfigured()}
      vendorPins={vendorPins.map((pin) => ({
        id: pin.id,
        ceremonyId: pin.ceremonyId,
        hostNote: pin.hostNote,
        vendor: pin.vendor,
      }))}
    />
  );
}
