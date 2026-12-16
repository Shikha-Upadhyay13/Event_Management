"use client";

import { useState } from "react";
import Link from "next/link";
import { CeremonyEditor } from "@/components/host/ceremony-editor";
import { CateringPanel } from "@/components/host/catering-panel";
import { DayOfReadinessCard } from "@/components/host/day-of-readiness-card";
import { EventArchiveControls } from "@/components/host/event-archive-controls";
import { EventDetailsForm } from "@/components/host/event-details-form";
import {
  EventVendorsPanel,
  type EventVendorPin,
} from "@/components/host/event-vendors-panel";
import { EventTeamPanel } from "@/components/host/event-team-panel";
import { InviteEditor } from "@/components/host/invite-editor";
import { ReplyDigestBar } from "@/components/host/reply-digest-bar";
import { ShareInviteBar } from "@/components/host/share-invite-bar";
import { TimelinePanel } from "@/components/host/timeline-panel";
import { Button } from "@/components/ui/button";
import type { EventStatus, EventType } from "@prisma/client";
import type {
  AllergyNoteEntry,
  CeremonyCateringSummary,
} from "@/lib/catering";
import { EVENT_TYPE_LABELS } from "@/lib/ceremonies";
import { computeDayOfReadiness } from "@/lib/day-of-readiness";
import { guestWhatsAppNudgeHref } from "@/lib/guest-nudge";
import type { TimelineContact, TimelineVendor } from "@/lib/timeline";
import { VENDOR_CATEGORY_LABELS } from "@/lib/vendors";
import { cn } from "@/lib/utils";

type Ceremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  hostNotes: string | null;
  sortOrder: number;
};

type Attendance = {
  ceremonyId: string;
  attending: string;
  mealPreference: string | null;
};

type Response = {
  id: string;
  respondentName: string;
  phone: string | null;
  partySize: number;
  attendances: Attendance[];
};

type TeamMember = {
  id: string;
  role: "OWNER" | "EDITOR" | "VIEWER";
  user: { id: string; email: string; name: string | null };
};

const TABS = [
  "overview",
  "timeline",
  "ceremonies",
  "vendors",
  "invite",
  "catering",
  "replies",
  "team",
] as const;

type Tab = (typeof TABS)[number];

export function EventWorkspace({
  event,
  summaries,
  allergies = [],
  responseCount,
  inviteUrl,
  posterUrl,
  responses,
  emailConfigured,
  posterAiEnabled,
  hasAiPoster,
  members,
  currentUserId,
  hostId,
  canEdit,
  canManageTeam,
  whatsappCloudConfigured,
  vendorPins = [],
}: {
  event: {
    id: string;
    title: string;
    eventType: EventType;
    status: EventStatus;
    coupleNames: string | null;
    city: string | null;
    startsOn: Date | string | null;
    bufferPercent: number;
    ceremonies: Ceremony[];
    invite: {
      message: string | null;
      posterTheme: string;
      isActive: boolean;
      publicToken: string;
    } | null;
  };
  summaries: CeremonyCateringSummary[];
  allergies?: AllergyNoteEntry[];
  responseCount: number;
  inviteUrl: string | null;
  posterUrl: string | null;
  responses: Response[];
  emailConfigured: boolean;
  posterAiEnabled: boolean;
  hasAiPoster: boolean;
  members: TeamMember[];
  currentUserId: string;
  hostId: string;
  canEdit: boolean;
  canManageTeam: boolean;
  whatsappCloudConfigured: boolean;
  vendorPins?: EventVendorPin[];
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const archived = event.status === "ARCHIVED";
  const editsAllowed = canEdit && !archived;
  const timelineVendors: TimelineVendor[] = vendorPins.map((pin) => ({
    id: pin.id,
    name: pin.vendor.name,
    categoryLabel: VENDOR_CATEGORY_LABELS[pin.vendor.category],
    phone: pin.vendor.phone,
    ceremonyId: pin.ceremonyId,
    hostNote: pin.hostNote,
  }));
  const timelineContacts: TimelineContact[] = members.map((member) => ({
    name: member.user.name,
    email: member.user.email,
    role: member.role,
    isHost: member.user.id === hostId,
  }));
  const readiness = computeDayOfReadiness({
    ceremonies: event.ceremonies,
    inviteActive: event.invite ? event.invite.isActive : null,
    responseCount,
    vendorCount: vendorPins.length,
    memberCount: members.length,
    hasNonHostEditor: members.some(
      (member) =>
        member.user.id !== hostId &&
        (member.role === "EDITOR" || member.role === "OWNER"),
    ),
    startsOn: event.startsOn,
    peakGuarantee: summaries.reduce(
      (peak, summary) => Math.max(peak, summary.recommendedGuarantee),
      0,
    ),
  });

  const eventDate = event.startsOn
    ? new Date(event.startsOn).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div>
      <div className="relative mb-6 overflow-hidden rounded-[calc(var(--radius)+0.25rem)] border border-[var(--border)]/80 bg-[var(--surface)]/85 p-5 shadow-[var(--shadow-sm)] sm:p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-12 right-0 h-36 w-36 rounded-full bg-[var(--hero-glow)] blur-2xl"
        />
        <p className="relative text-sm text-[var(--muted)]">
          <Link
            href="/dashboard"
            className="font-medium text-[var(--accent-hover)] hover:underline"
          >
            Events
          </Link>{" "}
          <span className="text-[var(--border-strong)]">/</span> {event.title}
        </p>
        <div className="relative mt-2 flex flex-wrap items-center gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-tight sm:text-4xl">
            {event.title}
          </h1>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-hover)]">
            {EVENT_TYPE_LABELS[event.eventType]}
          </span>
          {archived ? (
            <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold tracking-wide text-[var(--muted)] uppercase">
              Archived
            </span>
          ) : !canEdit ? (
            <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold tracking-wide text-[var(--muted)] uppercase">
              View only
            </span>
          ) : null}
        </div>
        <p className="relative mt-2 text-[var(--muted)]">
          {[event.coupleNames, event.city, eventDate]
            .filter(Boolean)
            .join(" · ") ||
            (editsAllowed
              ? "Add names and city in Event details below"
              : "No names or city set")}
        </p>
      </div>

      {inviteUrl && !archived ? (
        <ShareInviteBar
          title={event.title}
          inviteUrl={inviteUrl}
          ceremonies={event.ceremonies}
        />
      ) : null}

      {archived ? (
        <div className="mb-6 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]">
          This event is archived. Editing is paused and guest replies are
          closed. Owners can restore it from Overview.
        </div>
      ) : null}

      <div className="gc-tab-track mb-6">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "gc-tab shrink-0 px-3.5 py-2 text-sm capitalize",
              tab === id && "gc-tab-active",
            )}
          >
            {id}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="gc-stat p-5">
              <p className="text-sm text-[var(--muted)]">Household replies</p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight">
                {responseCount}
              </p>
            </div>
            <div className="gc-stat p-5">
              <p className="text-sm text-[var(--muted)]">
                {event.eventType === "WEDDING" ? "Ceremonies" : "Segments"}
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight">
                {event.ceremonies.length}
              </p>
            </div>
            <div className="gc-stat p-5">
              <p className="text-sm text-[var(--muted)]">Invite</p>
              <p className="mt-1 text-lg font-semibold text-[var(--accent-hover)]">
                {event.invite?.isActive ? "Accepting replies" : "Closed"}
              </p>
            </div>
          </div>

          <EventDetailsForm
            eventId={event.id}
            eventType={event.eventType}
            title={event.title}
            coupleNames={event.coupleNames}
            city={event.city}
            startsOn={event.startsOn}
            editable={editsAllowed}
          />

          <DayOfReadinessCard
            eventTitle={event.title}
            readiness={readiness}
            onOpenTab={(next) => setTab(next)}
          />

          <div>
            <h2 className="font-[family-name:var(--font-display)] text-xl">
              Next steps
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Jump into the part of the event you need next.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <button
                type="button"
                onClick={() => setTab("timeline")}
                className="gc-panel-interactive p-4 text-left"
              >
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Open timeline
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  See the run-of-day with times, venues, and live headcounts.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setTab("invite")}
                className="gc-panel-interactive p-4 text-left"
              >
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Share the invite
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Copy the link or open WhatsApp with your poster.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setTab("catering")}
                className="gc-panel-interactive p-4 text-left"
              >
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Check catering
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Watch plate counts and download the CSV.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setTab("vendors")}
                className="gc-panel-interactive p-4 text-left"
              >
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Vendor roster
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {vendorPins.length > 0
                    ? `${vendorPins.length} pinned · assign to agenda segments`
                    : "Pin matched vendors to segments for run day"}
                </p>
              </button>
            </div>
          </div>

          {!archived ? (
            <div className="gc-panel p-5">
              <p className="text-sm font-medium text-[var(--foreground)]">
                Reply digest
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Copy a WhatsApp summary or email yourself the latest replies.
              </p>
              <div className="mt-4">
                <ReplyDigestBar
                  eventId={event.id}
                  emailConfigured={emailConfigured}
                  whatsappCloudConfigured={whatsappCloudConfigured}
                />
              </div>
            </div>
          ) : null}

          {canManageTeam ? (
            <EventArchiveControls eventId={event.id} archived={archived} />
          ) : null}
        </div>
      )}

      {tab === "timeline" && (
        <div className="space-y-6">
          <DayOfReadinessCard
            eventTitle={event.title}
            readiness={readiness}
            compact
            onOpenTab={(next) => setTab(next)}
          />
          <TimelinePanel
            eventTitle={event.title}
            coupleNames={event.coupleNames}
            city={event.city}
            ceremonies={event.ceremonies}
            summaries={summaries}
            vendors={timelineVendors}
            contacts={timelineContacts}
            onEditCeremonies={
              editsAllowed ? () => setTab("ceremonies") : undefined
            }
          />
        </div>
      )}

      {tab === "ceremonies" &&
        (editsAllowed ? (
          <CeremonyEditor eventId={event.id} ceremonies={event.ceremonies} />
        ) : (
          <ReadOnlyCeremonies
            ceremonies={event.ceremonies}
            wedding={event.eventType === "WEDDING"}
          />
        ))}

      {tab === "vendors" && (
        <EventVendorsPanel
          eventId={event.id}
          pins={vendorPins}
          ceremonies={event.ceremonies.map((ceremony) => ({
            id: ceremony.id,
            label: ceremony.label,
          }))}
          canEdit={editsAllowed}
        />
      )}

      {tab === "invite" && event.invite && inviteUrl && (
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
          <div className="order-2 xl:order-1">
            {editsAllowed ? (
              <InviteEditor
                eventId={event.id}
                message={event.invite.message ?? ""}
                posterTheme={event.invite.posterTheme}
                isActive={event.invite.isActive}
                title={event.title}
                inviteUrl={inviteUrl}
                posterAiEnabled={posterAiEnabled}
                hasAiPoster={hasAiPoster}
                ceremonies={event.ceremonies}
              />
            ) : (
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-5 text-sm shadow-[var(--shadow-sm)]">
                <p className="text-[var(--muted)]">Invite message</p>
                <p className="mt-2 whitespace-pre-wrap text-[var(--foreground)]">
                  {event.invite.message || "No message yet."}
                </p>
                <p className="mt-4 text-[var(--muted)]">
                  Theme: {event.invite.posterTheme} ·{" "}
                  {event.invite.isActive ? "Accepting replies" : "Closed"}
                </p>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  {archived
                    ? "Archived — restore the event to edit the invite."
                    : "View-only access — ask an owner to grant editor."}
                </p>
              </div>
            )}
          </div>
          <div className="order-1 xl:order-2 xl:sticky xl:top-24">
            <p className="mb-3 text-sm text-[var(--muted)]">Poster preview</p>
            {posterUrl ? (
              <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={posterUrl}
                  alt={`Invite poster for ${event.title}`}
                  className="block h-auto w-full object-contain"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-10 text-center text-sm text-[var(--muted)]">
                Poster preview appears here after the invite is ready.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "catering" && (
        <CateringPanel
          eventId={event.id}
          eventTitle={event.title}
          bufferPercent={event.bufferPercent}
          summaries={summaries}
          allergies={allergies}
          responseCount={responseCount}
        />
      )}

      {tab === "replies" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl">
                Replies
              </h2>
              <p className="text-sm text-[var(--muted)]">
                {responseCount} household{" "}
                {responseCount === 1 ? "reply" : "replies"} so far. Download a
                guest list CSV for spreadsheets or vendors.
              </p>
            </div>
            <Button asChild variant="secondary">
              <a href={`/events/${event.id}/replies/export`}>Download CSV</a>
            </Button>
          </div>
          <ReplyDigestBar
            eventId={event.id}
            emailConfigured={emailConfigured}
            whatsappCloudConfigured={whatsappCloudConfigured}
          />
          {responses.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
              No replies yet. Share the invite link on WhatsApp.
            </p>
          ) : (
            <ul className="gc-panel divide-y divide-[var(--border)] overflow-hidden">
              {responses.map((response) => {
                const nudgeHref = guestWhatsAppNudgeHref({
                  phone: response.phone,
                  respondentName: response.respondentName,
                  eventTitle: event.title,
                  inviteUrl,
                });
                return (
                  <li
                    key={response.id}
                    className="px-4 py-3 text-sm transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/people/${response.id}`}
                        className="font-medium text-[var(--accent-hover)] hover:underline"
                      >
                        {response.respondentName}
                      </Link>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-[var(--muted)]">
                          {response.partySize}{" "}
                          {response.partySize === 1 ? "person" : "people"}
                        </span>
                        {nudgeHref ? (
                          <a
                            href={nudgeHref}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-[var(--accent-hover)] hover:underline"
                          >
                            WhatsApp
                          </a>
                        ) : null}
                      </div>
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
                );
              })}
            </ul>
          )}
        </div>
      )}

      {tab === "team" && (
        <EventTeamPanel
          eventId={event.id}
          members={members}
          currentUserId={currentUserId}
          canManage={canManageTeam}
          hostId={hostId}
        />
      )}
    </div>
  );
}

function ReadOnlyCeremonies({
  ceremonies,
  wedding,
}: {
  ceremonies: Ceremony[];
  wedding: boolean;
}) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-[var(--shadow-sm)]">
      <h2 className="font-[family-name:var(--font-display)] text-xl">
        {wedding ? "Ceremonies" : "Segments"}
      </h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        View-only access — ask an owner to grant editor.
      </p>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {ceremonies.map((ceremony) => (
          <li key={ceremony.id} className="py-3 text-sm">
            <p className="font-medium">{ceremony.label}</p>
            <p className="text-[var(--muted)]">
              {[
                ceremony.venue,
                ceremony.startsAt
                  ? new Date(ceremony.startsAt).toLocaleString("en-IN")
                  : null,
                ceremony.endsAt
                  ? `ends ${new Date(ceremony.endsAt).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ") || "Venue and time not set"}
            </p>
            {ceremony.hostNotes ? (
              <p className="mt-1 text-[var(--foreground)]">{ceremony.hostNotes}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
