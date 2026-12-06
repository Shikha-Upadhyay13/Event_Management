"use client";

import { useMemo, useState, useTransition } from "react";
import { submitRsvpAction } from "@/actions/rsvp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Ceremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: string | null;
};

type AttendanceDraft = {
  attending: "YES" | "NO" | "MAYBE";
  mealPreference: "VEG" | "NON_VEG" | "JAIN" | "CHILD" | "OTHER" | "";
  allergyNote: string;
};

export function RsvpForm({
  token,
  ceremonies,
}: {
  token: string;
  ceremonies: Ceremony[];
}) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState(1);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const [attendance, setAttendance] = useState<Record<string, AttendanceDraft>>(
    () =>
      Object.fromEntries(
        ceremonies.map((c) => [
          c.id,
          { attending: "YES", mealPreference: "VEG", allergyNote: "" },
        ]),
      ),
  );

  const steps = useMemo(
    () => ["Your household", "Ceremonies & food", "Confirm"],
    [],
  );

  function updateAttendance(id: string, patch: Partial<AttendanceDraft>) {
    setAttendance((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  }

  function submit() {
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
          attending: attendance[c.id].attending,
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
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">
          Thank you
        </h2>
        <p className="mt-2 text-[var(--muted)]">
          Your reply is saved. The hosts will use it for catering.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
      <div className="mb-5 flex gap-2">
        {steps.map((label, index) => (
          <div
            key={label}
            className={`h-1 flex-1 rounded-full ${
              index <= step ? "bg-[var(--accent)]" : "bg-[var(--surface-muted)]"
            }`}
            aria-label={label}
          />
        ))}
      </div>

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
            <Label htmlFor="partySize">How many people in your household?</Label>
            <Input
              id="partySize"
              type="number"
              min={1}
              max={30}
              value={partySize}
              onChange={(e) => setPartySize(Number(e.target.value))}
              className="mt-1.5"
            />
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
              If you reply again with the same phone, we update your previous answer.
            </p>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          {ceremonies.map((ceremony) => {
            const draft = attendance[ceremony.id];
            return (
              <fieldset
                key={ceremony.id}
                className="rounded-lg border border-[var(--border)] p-4"
              >
                <legend className="px-1 text-sm font-semibold">
                  {ceremony.label}
                </legend>
                {ceremony.venue && (
                  <p className="mb-2 text-xs text-[var(--muted)]">
                    {ceremony.venue}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {(["YES", "MAYBE", "NO"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        updateAttendance(ceremony.id, { attending: value })
                      }
                      className={`rounded-md px-3 py-2 text-sm ${
                        draft.attending === value
                          ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                          : "bg-[var(--surface-muted)]"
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
                            ["CHILD", "Child meal"],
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
                            className={`rounded-md px-3 py-2 text-sm ${
                              draft.mealPreference === value
                                ? "bg-[var(--ink)] text-white"
                                : "bg-[var(--surface-muted)]"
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

      <div className="mt-6 flex justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0 || pending}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          Back
        </Button>
        {step < 2 ? (
          <Button
            type="button"
            disabled={step === 0 && name.trim().length < 2}
            onClick={() => setStep((s) => s + 1)}
          >
            Continue
          </Button>
        ) : (
          <Button type="button" disabled={pending} onClick={submit}>
            {pending ? "Submitting…" : "Submit reply"}
          </Button>
        )}
      </div>
    </div>
  );
}
