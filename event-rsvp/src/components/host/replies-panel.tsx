"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AddHouseholdForm } from "@/components/host/add-household-form";
import { DeleteGuestResponseButton } from "@/components/host/delete-guest-response-button";
import { ImportRepliesCsv } from "@/components/host/import-replies-csv";
import { ReplyDigestBar } from "@/components/host/reply-digest-bar";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import {
  ATTENDANCE_FILTERS,
  buildBulkNudgeListText,
  guestWhatsAppNudgeHref,
  responseMatchesAttendanceFilter,
  responseMatchesQuery,
  responsesWithNudgePhone,
  unansweredCeremonyIds,
  type AttendanceFilter,
} from "@/lib/guest-nudge";
import {
  duplicatePhoneCount,
  groupDuplicatePhoneResponses,
} from "@/lib/phone";
import {
  replyDeadlineCountdownLabel,
  replyDeadlineReminderLine,
} from "@/lib/reply-deadline";
import { cn } from "@/lib/utils";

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
  updatedAt?: Date | string | null;
  attendances: Attendance[];
};

type Ceremony = {
  id: string;
  label: string;
  sortOrder?: number;
};

export function RepliesPanel({
  eventId,
  eventTitle,
  inviteUrl,
  ceremonies,
  responses,
  responseCount,
  emailConfigured,
  whatsappCloudConfigured,
  canEdit = false,
  replyBy = null,
}: {
  eventId: string;
  eventTitle: string;
  inviteUrl: string | null;
  ceremonies: Ceremony[];
  responses: Response[];
  responseCount: number;
  emailConfigured: boolean;
  whatsappCloudConfigured?: boolean;
  canEdit?: boolean;
  replyBy?: Date | string | null;
}) {
  const replyByLine = replyDeadlineReminderLine(replyBy);
  const countdown = replyDeadlineCountdownLabel(replyBy);
  const [filter, setFilter] = useState<AttendanceFilter>("ALL");
  const [segmentId, setSegmentId] = useState("");
  const [query, setQuery] = useState("");
  const [nudgeIndex, setNudgeIndex] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

  const ceremonyIds = useMemo(
    () => ceremonies.map((ceremony) => ceremony.id),
    [ceremonies],
  );

  function missingSegmentLabels(response: Response): string[] {
    return unansweredCeremonyIds(response.attendances, ceremonyIds).map(
      (id) => ceremonies.find((c) => c.id === id)?.label ?? "Ceremony",
    );
  }

  const filtered = useMemo(
    () =>
      responses.filter(
        (response) =>
          responseMatchesAttendanceFilter(
            response.attendances,
            filter,
            segmentId || null,
            ceremonyIds,
          ) && responseMatchesQuery(response, query),
      ),
    [responses, filter, segmentId, ceremonyIds, query],
  );

  const nudgeable = useMemo(
    () => responsesWithNudgePhone(filtered),
    [filtered],
  );

  const duplicateGroups = useMemo(
    () => groupDuplicatePhoneResponses(responses),
    [responses],
  );
  const duplicateIds = useMemo(() => {
    const ids = new Set<string>();
    for (const group of duplicateGroups) {
      for (const member of group.members) ids.add(member.id);
    }
    return ids;
  }, [duplicateGroups]);
  const extraDuplicateCount = duplicatePhoneCount(duplicateGroups);

  const statusLabel =
    ATTENDANCE_FILTERS.find((item) => item.id === filter)?.label ?? "All";
  const segmentLabel = segmentId
    ? ceremonies.find((ceremony) => ceremony.id === segmentId)?.label ?? null
    : null;
  const filterLabel =
    filter !== "ALL" && segmentLabel
      ? `${statusLabel} · ${segmentLabel}`
      : statusLabel;

  function selectFilter(next: AttendanceFilter) {
    setFilter(next);
    setNudgeIndex(0);
    setMessage(null);
  }

  function selectSegment(next: string) {
    setSegmentId(next);
    setNudgeIndex(0);
    setMessage(null);
  }

  function updateQuery(next: string) {
    setQuery(next);
    setNudgeIndex(0);
    setMessage(null);
  }

  function copyNudgeList() {
    setMessage(null);
    startTransition(async () => {
      if (nudgeable.length === 0) {
        setTone("error");
        setMessage("No filtered households with a usable phone.");
        return;
      }
      try {
        await navigator.clipboard.writeText(
          buildBulkNudgeListText({
            eventTitle,
            inviteUrl,
            filterLabel,
            replyByLine,
            responses: nudgeable.map((response) => ({
              respondentName: response.respondentName,
              phone: response.phone,
              missingSegmentLabels: missingSegmentLabels(response),
            })),
          }),
        );
        setTone("success");
        setMessage(`Copied ${nudgeable.length} check-in contact${nudgeable.length === 1 ? "" : "s"}`);
      } catch {
        setTone("error");
        setMessage("Could not copy. Try again.");
      }
    });
  }

  function openNextNudge() {
    setMessage(null);
    startTransition(() => {
      if (nudgeable.length === 0) {
        setTone("error");
        setMessage("No filtered households with a usable phone.");
        return;
      }
      const index = nudgeIndex % nudgeable.length;
      const response = nudgeable[index]!;
      const href = guestWhatsAppNudgeHref({
        phone: response.phone,
        respondentName: response.respondentName,
        eventTitle,
        inviteUrl,
        replyByLine,
        missingSegmentLabels: missingSegmentLabels(response),
      });
      if (!href) {
        setTone("error");
        setMessage("Could not open WhatsApp for that guest.");
        return;
      }
      window.open(href, "_blank", "noopener,noreferrer");
      const nextIndex = (index + 1) % nudgeable.length;
      setNudgeIndex(nextIndex);
      setTone("success");
      setMessage(
        nextIndex === 0
          ? `Opened WhatsApp for ${response.respondentName} · end of list`
          : `Opened WhatsApp for ${response.respondentName} · ${nudgeable.length - nextIndex} left`,
      );
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            Replies
          </h2>
          <p className="text-sm text-[var(--muted)]">
            {responseCount} household{" "}
            {responseCount === 1 ? "reply" : "replies"} so far. Filter by
            attendance, then nudge maybes that still have a phone.
          </p>
        </div>
        <Button asChild variant="secondary">
          <a href={`/events/${eventId}/replies/export`}>Download CSV</a>
        </Button>
      </div>

      <ReplyDigestBar
        eventId={eventId}
        emailConfigured={emailConfigured}
        whatsappCloudConfigured={whatsappCloudConfigured}
      />

      {countdown ? (
        <p className="rounded-xl bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent-hover)]">
          Reply deadline: {countdown}.
          {replyByLine
            ? " Check-in WhatsApp messages include “Please reply by …” while the deadline is still open."
            : " Guest replies on the invite are closed."}
        </p>
      ) : null}

      {duplicateGroups.length > 0 ? (
        <div className="space-y-3 rounded-xl border border-red-200 bg-[var(--danger-soft)] p-4">
          <div>
            <p className="text-sm font-medium text-[var(--danger)]">
              {extraDuplicateCount} extra{" "}
              {extraDuplicateCount === 1 ? "reply" : "replies"} share a phone
              number
            </p>
            <p className="mt-1 text-sm text-[var(--danger)]">
              Plate counts include every copy. Keep the latest reply and delete
              the extras.
            </p>
          </div>
          <ul className="space-y-3">
            {duplicateGroups.map((group) => (
              <li
                key={group.key}
                className="rounded-lg border border-red-200 bg-[var(--surface)] p-3"
              >
                <p className="text-xs text-[var(--muted)]">
                  Same number as {group.members[0]!.phone}
                </p>
                <ul className="mt-2 space-y-2">
                  {group.members.map((member) => {
                    const keep = member.id === group.keepId;
                    return (
                      <li
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <Link
                            href={`/people/${member.id}`}
                            className="font-medium text-[var(--accent-hover)] hover:underline"
                          >
                            {member.respondentName}
                          </Link>
                          <span className="text-[var(--muted)]">
                            {" "}
                            · {member.partySize}{" "}
                            {member.partySize === 1 ? "person" : "people"}
                            {member.phone ? ` · ${member.phone}` : ""}
                          </span>
                          {keep ? (
                            <span className="ml-2 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-hover)]">
                              Latest reply
                            </span>
                          ) : null}
                        </div>
                        {canEdit && !keep ? (
                          <DeleteGuestResponseButton
                            responseId={member.id}
                            respondentName={member.respondentName}
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {canEdit ? (
        <>
          <AddHouseholdForm eventId={eventId} ceremonies={ceremonies} />
          <ImportRepliesCsv eventId={eventId} />
        </>
      ) : null}

      {responses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
          No replies yet. Share the invite link on WhatsApp
          {canEdit ? ", or add a household reply above" : ""}.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-[14rem] flex-1 sm:max-w-xs">
              <label htmlFor="replies-q" className="sr-only">
                Search name or phone
              </label>
              <Input
                id="replies-q"
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                placeholder="Priya or 98…"
              />
            </div>
            <div className="gc-tab-track w-full max-w-lg sm:w-auto">
              {ATTENDANCE_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectFilter(item.id)}
                  className={cn(
                    "gc-chip px-3 py-1.5 text-sm",
                    filter === item.id && "gc-chip-active",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {ceremonies.length > 1 ? (
              <div>
                <label htmlFor="replies-segment" className="sr-only">
                  Segment
                </label>
                <select
                  id="replies-segment"
                  value={segmentId}
                  onChange={(event) => selectSegment(event.target.value)}
                  className="flex h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] hover:border-[var(--border-strong)]"
                >
                  <option value="">Any segment</option>
                  {ceremonies.map((ceremony) => (
                    <option key={ceremony.id} value={ceremony.id}>
                      {ceremony.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending || nudgeable.length === 0}
                onClick={copyNudgeList}
              >
                Copy check-in list
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending || nudgeable.length === 0}
                onClick={openNextNudge}
              >
                {nudgeable.length === 0
                  ? "Nudge next"
                  : `Nudge next (${nudgeable.length})`}
              </Button>
            </div>
          </div>

          <FormMessage message={message} tone={tone} />

          <p className="text-sm text-[var(--muted)]">
            Showing {filtered.length} of {responses.length}
            {filter === "ALL"
              ? ""
              : ` · ${statusLabel.toLowerCase()} on ${segmentLabel ?? "any segment"}`}
            {query.trim() ? ` · search “${query.trim()}”` : ""}
            {nudgeable.length > 0
              ? ` · ${nudgeable.length} with phone`
              : filtered.length > 0
                ? " · none with a usable phone"
                : ""}
            .
          </p>

          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">
              {query.trim()
                ? "No households match this search and filter."
                : filter === "NONE"
                  ? `Every household has answered for ${segmentLabel ?? "every segment"}.`
                  : "No households match this attendance filter."}
            </p>
          ) : (
            <ul className="gc-panel divide-y divide-[var(--border)] overflow-hidden">
              {filtered.map((response) => {
                const missing = missingSegmentLabels(response);
                const nudgeHref = guestWhatsAppNudgeHref({
                  phone: response.phone,
                  respondentName: response.respondentName,
                  eventTitle,
                  inviteUrl,
                  replyByLine,
                  missingSegmentLabels: missing,
                });
                return (
                  <li
                    key={response.id}
                    className="px-4 py-3 text-sm transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/people/${response.id}`}
                          className="font-medium text-[var(--accent-hover)] hover:underline"
                        >
                          {response.respondentName}
                        </Link>
                        {duplicateIds.has(response.id) ? (
                          <span className="rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-xs font-medium text-[var(--danger)]">
                            Duplicate phone
                          </span>
                        ) : null}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-[var(--muted)]">
                          {response.partySize}{" "}
                          {response.partySize === 1 ? "person" : "people"}
                          {response.phone ? ` · ${response.phone}` : ""}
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
                        {canEdit ? (
                          <DeleteGuestResponseButton
                            responseId={response.id}
                            respondentName={response.respondentName}
                          />
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-1 text-[var(--muted)]">
                      {[
                        ...response.attendances.map((a) => {
                          const ceremony = ceremonies.find(
                            (c) => c.id === a.ceremonyId,
                          );
                          return `${ceremony?.label ?? "Ceremony"}: ${a.attending}${
                            a.mealPreference ? ` (${a.mealPreference})` : ""
                          }`;
                        }),
                        ...missing.map((label) => `${label}: no answer`),
                      ].join(" · ")}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
