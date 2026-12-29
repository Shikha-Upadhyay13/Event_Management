"use client";

import { useMemo, useState, useTransition } from "react";
import { lookupRsvpAction, submitRsvpAction } from "@/actions/rsvp";
import { joinSegmentLabels, unansweredCeremonyIds } from "@/lib/guest-nudge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildInviteIcs,
  ceremoniesToIcsEvents,
  downloadIcsFile,
} from "@/lib/ics";
import { validatePartySize } from "@/lib/party-size";
import {
  blankRsvpDrafts,
  rsvpCeremoniesStepError,
  type RsvpAttendanceChoice,
} from "@/lib/rsvp-draft";

type Ceremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: string | null;
};

type AttendanceDraft = {
  attending: RsvpAttendanceChoice;
  mealPreference: "VEG" | "NON_VEG" | "JAIN" | "CHILD" | "OTHER" | "";
  allergyNote: string;
};

function defaultAttendance(
  ceremonies: Ceremony[],
): Record<string, AttendanceDraft> {
  const blanks = blankRsvpDrafts(ceremonies.map((ceremony) => ceremony.id));
  return Object.fromEntries(
    ceremonies.map((ceremony) => [
      ceremony.id,
      {
        attending: blanks[ceremony.id]!.attending,
        mealPreference: "",
        allergyNote: "",
      },
    ]),
  );
}

export function RsvpForm({
  token,
  eventTitle,
  ceremonies,
  maxPartySize = 30,
}: {
  token: string;
  eventTitle: string;
  ceremonies: Ceremony[];
  maxPartySize?: number;
}) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState(1);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isUpdate, setIsUpdate] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  /** Segments missing from the guest's earlier reply; they must pick an answer. */
  const [newSegmentIds, setNewSegmentIds] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const newSegmentLabels = joinSegmentLabels(
    ceremonies
      .filter((ceremony) => newSegmentIds.includes(ceremony.id))
      .map((ceremony) => ceremony.label),
  );

  const [attendance, setAttendance] = useState<Record<string, AttendanceDraft>>(
    () => defaultAttendance(ceremonies),
  );

  const steps = useMemo(
    () => [
      "Household",
      "Ceremonies",
      isUpdate ? "Update reply" : "Confirm",
    ],
    [isUpdate],
  );

  function updateAttendance(id: string, patch: Partial<AttendanceDraft>) {
    setAttendance((prev) => {
      const current = prev[id] ?? {
        attending: "" as const,
        mealPreference: "" as const,
        allergyNote: "",
      };
      const next = { ...current, ...patch };
      if (patch.attending && patch.attending !== "YES") {
        next.mealPreference = "";
        next.allergyNote = "";
      }
      return { ...prev, [id]: next };
    });
  }

  function continueFromCeremonies() {
    const stepError = rsvpCeremoniesStepError(ceremonies, attendance);
    if (stepError) {
      setError(stepError);
      return;
    }
    setError(null);
    setStep((s) => s + 1);
  }

  async function continueFromHousehold() {
    setError(null);
    const sizeError = validatePartySize(partySize, maxPartySize);
    if (sizeError) {
      setError(sizeError);
      return;
    }
    const cleaned = phone.trim();
    if (!cleaned) {
      setIsUpdate(false);
      setNewSegmentIds([]);
      setStep(1);
      return;
    }

    setLookingUp(true);
    try {
      const result = await lookupRsvpAction(token, cleaned);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (result.found === true) {
        setIsUpdate(true);
        setName(result.respondentName);
        setPhone(result.phone);
        setPartySize(result.partySize);
        setNotes(result.notes);
        setAttendance(() => {
          const next = defaultAttendance(ceremonies);
          for (const a of result.attendances) {
            next[a.ceremonyId] = {
              attending: a.attending,
              mealPreference: a.mealPreference ?? "",
              allergyNote: a.allergyNote,
            };
          }
          return next;
        });
        setNewSegmentIds(
          unansweredCeremonyIds(
            result.attendances,
            ceremonies.map((ceremony) => ceremony.id),
          ),
        );
      } else {
        setIsUpdate(false);
        setNewSegmentIds([]);
        setAttendance(defaultAttendance(ceremonies));
      }
      setStep(1);
    } finally {
      setLookingUp(false);
    }
  }

  function submit() {
    const stepError = rsvpCeremoniesStepError(ceremonies, attendance);
    if (stepError) {
      setError(stepError);
      setStep(1);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await submitRsvpAction({
        token,
        respondentName: name,
        phone,
        partySize,
        notes,
        attendances: ceremonies.map((c) => ({
          ceremonyId: c.id,
          attending: attendance[c.id].attending as "YES" | "NO" | "MAYBE",
          mealPreference:
            attendance[c.id].attending === "YES"
              ? attendance[c.id].mealPreference || null
              : null,
          allergyNote: attendance[c.id].allergyNote,
        })),
      });

      if (result?.error) {
        setError(result.error);
        return;
      }
      setDone(true);
    });
  }

  if (done) {
    const ics = buildInviteIcs({
      events: ceremoniesToIcsEvents({
        eventTitle,
        ceremonies: ceremonies.filter((ceremony) => {
          const draft = attendance[ceremony.id];
          return draft?.attending === "YES" && Boolean(ceremony.startsAt);
        }),
        descriptionPrefix: `You're marked attending at ${eventTitle}.`,
      }),
    });

    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">
          {isUpdate ? "Reply updated" : "Reply received"}
        </h2>
        <p className="mt-3 text-[var(--muted)]">
          Thank you, {name}. The hosts will use this for catering.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {ics ? (
            <Button
              type="button"
              onClick={() => {
                const safe = eventTitle.replace(/[^\w\-]+/g, "_") || "event";
                downloadIcsFile(`${safe}_calendar`, ics);
              }}
            >
              Add to calendar
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDone(false);
              setStep(2);
              setIsUpdate(true);
            }}
          >
            Edit reply
          </Button>
        </div>
        {ics ? (
          <p className="mt-3 text-xs text-[var(--muted)]">
            Downloads a .ics file for the segments you marked attending.
          </p>
        ) : (
          <p className="mt-3 text-xs text-[var(--muted)]">
            Calendar download appears when a segment you attend has a start
            time.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{steps[step]}</p>
        <p className="text-xs text-[var(--muted)]">
          Step {step + 1} of {steps.length}
        </p>
      </div>
      <div className="mb-5 flex gap-2">
        {steps.map((label, index) => (
          <div
            key={label}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              index <= step ? "bg-[var(--accent)]" : "bg-[var(--surface-muted)]"
            }`}
            aria-hidden
          />
        ))}
      </div>

      {isUpdate && step > 0 && (
        <p className="mb-4 rounded-md bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--accent)]">
          Updating your previous reply for this phone number.
        </p>
      )}

      <div className="pb-24">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Your name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="partySize">People in your household</Label>
              <Input
                id="partySize"
                type="number"
                min={1}
                max={maxPartySize}
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="mt-1.5"
              />
              {maxPartySize < 30 ? (
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Up to {maxPartySize}{" "}
                  {maxPartySize === 1 ? "person" : "people"} per reply.
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                autoComplete="tel"
                className="mt-1.5"
              />
              <p className="mt-1 text-xs text-[var(--muted)]">
                Same phone later finds and updates your previous reply.
              </p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {newSegmentLabels ? (
              <p className="rounded-md bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--accent-hover)]">
                The hosts added {newSegmentLabels} since your last reply.
                Choose an answer for {newSegmentIds.length === 1 ? "it" : "each"}{" "}
                to continue.
              </p>
            ) : !isUpdate ? (
              <p className="rounded-md bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--muted)]">
                Choose Coming, Maybe, or Can&apos;t make it for each segment.
                Coming also needs a meal.
              </p>
            ) : null}
            {ceremonies.map((ceremony) => {
              const draft = attendance[ceremony.id];
              const isNew = newSegmentIds.includes(ceremony.id);
              return (
                <fieldset
                  key={ceremony.id}
                  className={`rounded-lg border p-4 ${
                    isNew
                      ? "border-[var(--accent)]"
                      : "border-[var(--border)]"
                  }`}
                >
                  <legend className="px-1 text-sm font-semibold">
                    {ceremony.label}
                    {isNew ? (
                      <span className="ml-2 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-hover)]">
                        New
                      </span>
                    ) : null}
                  </legend>
                  {(ceremony.venue || ceremony.startsAt) && (
                    <p className="mb-2 text-xs text-[var(--muted)]">
                      {[
                        ceremony.startsAt
                          ? new Date(ceremony.startsAt).toLocaleString("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              hour: "numeric",
                              minute: "2-digit",
                            })
                          : null,
                        ceremony.venue,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {(["YES", "MAYBE", "NO"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          updateAttendance(ceremony.id, { attending: value });
                          if (isNew) {
                            setNewSegmentIds((prev) =>
                              prev.filter((id) => id !== ceremony.id),
                            );
                            setError(null);
                          }
                        }}
                        className={`gc-chip px-3 py-2 text-sm ${
                          draft.attending === value ? "gc-chip-active" : ""
                        }`}
                      >
                        {value === "YES"
                          ? "Coming"
                          : value === "MAYBE"
                            ? "Maybe"
                            : "Can’t make it"}
                      </button>
                    ))}
                  </div>
                  {draft.attending === "YES" && (
                    <div className="mt-3 space-y-3">
                      <div>
                        <Label>Food preference</Label>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {(
                            [
                              ["VEG", "Veg"],
                              ["NON_VEG", "Non-veg"],
                              ["JAIN", "Jain"],
                              ["CHILD", "Child"],
                              ["OTHER", "Other"],
                            ] as const
                          ).map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() =>
                                updateAttendance(ceremony.id, {
                                  mealPreference: value,
                                })
                              }
                              className={`gc-chip px-3 py-2 text-sm ${
                                draft.mealPreference === value
                                  ? "gc-chip-active"
                                  : ""
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label htmlFor={`allergy-${ceremony.id}`}>
                          Allergy note (optional)
                        </Label>
                        <Input
                          id={`allergy-${ceremony.id}`}
                          value={draft.allergyNote}
                          onChange={(e) =>
                            updateAttendance(ceremony.id, {
                              allergyNote: e.target.value,
                            })
                          }
                          className="mt-1.5"
                        />
                      </div>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg bg-[var(--surface-muted)] p-4 text-sm">
              <p>
                <span className="text-[var(--muted)]">Name:</span> {name}
              </p>
              <p>
                <span className="text-[var(--muted)]">People:</span> {partySize}
              </p>
              <ul className="mt-3 space-y-1">
                {ceremonies.map((c) => (
                  <li key={c.id}>
                    {c.label}: {attendance[c.id].attending}
                    {attendance[c.id].attending === "YES"
                      ? ` · ${attendance[c.id].mealPreference}`
                      : ""}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Label htmlFor="notes">Anything else? (optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0 || pending || lookingUp}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </Button>
          {step === 0 ? (
            <Button
              type="button"
              disabled={name.trim().length < 2 || lookingUp}
              onClick={() => void continueFromHousehold()}
            >
              {lookingUp ? "Looking up…" : "Continue"}
            </Button>
          ) : step < 2 ? (
            <Button type="button" onClick={continueFromCeremonies}>
              Continue
            </Button>
          ) : (
            <Button type="button" disabled={pending} onClick={submit}>
              {pending
                ? isUpdate
                  ? "Updating…"
                  : "Submitting…"
                : isUpdate
                  ? "Update reply"
                  : "Submit reply"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
