"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { createGuestResponseAction } from "@/actions/guest-responses";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type MealPreference = "VEG" | "NON_VEG" | "JAIN" | "CHILD" | "OTHER";
type Attending = "YES" | "NO" | "MAYBE";

type Ceremony = {
  id: string;
  label: string;
  sortOrder?: number;
};

type AttendanceDraft = {
  attending: Attending;
  mealPreference: MealPreference | null;
  allergyNote: string;
};

const MEALS: Array<[MealPreference, string]> = [
  ["VEG", "Veg"],
  ["NON_VEG", "Non-veg"],
  ["JAIN", "Jain"],
  ["CHILD", "Child"],
  ["OTHER", "Other"],
];

function defaultAttendanceMap(ceremonies: Ceremony[]) {
  const map: Record<string, AttendanceDraft> = {};
  for (const ceremony of ceremonies) {
    map[ceremony.id] = {
      attending: "MAYBE",
      mealPreference: null,
      allergyNote: "",
    };
  }
  return map;
}

export function AddHouseholdForm({
  eventId,
  ceremonies,
}: {
  eventId: string;
  ceremonies: Ceremony[];
}) {
  const router = useRouter();
  const ordered = useMemo(
    () =>
      [...ceremonies].sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      ),
    [ceremonies],
  );
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState(1);
  const [notes, setNotes] = useState("");
  const [attendance, setAttendance] = useState(() =>
    defaultAttendanceMap(ordered),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

  function updateAttendance(
    ceremonyId: string,
    patch: Partial<AttendanceDraft>,
  ) {
    setAttendance((prev) => {
      const current = prev[ceremonyId] ?? {
        attending: "MAYBE" as const,
        mealPreference: null,
        allergyNote: "",
      };
      const next = { ...current, ...patch };
      if (patch.attending && patch.attending !== "YES") {
        next.mealPreference = null;
        next.allergyNote = "";
      }
      return { ...prev, [ceremonyId]: next };
    });
  }

  function resetForm() {
    setName("");
    setPhone("");
    setPartySize(1);
    setNotes("");
    setAttendance(defaultAttendanceMap(ordered));
  }

  function save() {
    setMessage(null);
    startTransition(async () => {
      const result = await createGuestResponseAction({
        eventId,
        respondentName: name,
        phone,
        partySize,
        notes,
        attendances: ordered.map((ceremony) => {
          const draft = attendance[ceremony.id] ?? {
            attending: "MAYBE" as const,
            mealPreference: null,
            allergyNote: "",
          };
          return {
            ceremonyId: ceremony.id,
            attending: draft.attending,
            mealPreference:
              draft.attending === "YES" ? draft.mealPreference : null,
            allergyNote:
              draft.attending === "YES" ? draft.allergyNote.trim() : "",
          };
        }),
      });
      if (result?.error) {
        setTone("error");
        setMessage(result.error);
        return;
      }
      resetForm();
      setOpen(false);
      if (result?.responseId) {
        router.push(`/people/${result.responseId}`);
        router.refresh();
        return;
      }
      setTone("success");
      setMessage(result?.message ?? "Household reply added");
      router.refresh();
    });
  }

  if (ordered.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--border)] px-4 py-6 text-sm text-[var(--muted)]">
        Add at least one segment before recording a household reply.
      </p>
    );
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-4">
        <div>
          <p className="text-sm font-medium text-[var(--foreground)]">
            Add a household reply
          </p>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            Record a phone or walk-in RSVP without the public invite link.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
          Add household
        </Button>
      </div>
    );
  }

  return (
    <section className="gc-panel space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-xl">
            New household reply
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Capture name, phone, and attendance for someone who replied offline.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setOpen(false);
            setMessage(null);
          }}
        >
          Cancel
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="add-guest-name">Household name</Label>
          <Input
            id="add-guest-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={100}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="add-guest-phone">Phone (optional)</Label>
          <Input
            id="add-guest-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={20}
            placeholder="+91 98…"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="add-guest-party">Party size</Label>
          <Input
            id="add-guest-party"
            type="number"
            min={1}
            max={30}
            value={partySize}
            onChange={(event) =>
              setPartySize(Number(event.target.value) || 1)
            }
            className="mt-1.5 w-28"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="add-guest-notes">Notes (optional)</Label>
        <Textarea
          id="add-guest-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={500}
          rows={2}
          className="mt-1.5"
        />
      </div>

      <div className="space-y-3">
        {ordered.map((ceremony) => {
          const draft = attendance[ceremony.id] ?? {
            attending: "MAYBE" as const,
            mealPreference: null,
            allergyNote: "",
          };
          return (
            <fieldset
              key={ceremony.id}
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <legend className="px-1 text-sm font-semibold">
                {ceremony.label}
              </legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["YES", "Coming"],
                    ["MAYBE", "Maybe"],
                    ["NO", "Can’t make it"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() =>
                      updateAttendance(ceremony.id, { attending: value })
                    }
                    className={cn(
                      "gc-chip px-3 py-2 text-sm",
                      draft.attending === value && "gc-chip-active",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {draft.attending === "YES" ? (
                <div className="mt-3 space-y-3">
                  <div>
                    <Label>Food preference</Label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {MEALS.map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() =>
                            updateAttendance(ceremony.id, {
                              mealPreference: value,
                            })
                          }
                          className={cn(
                            "gc-chip px-3 py-2 text-sm",
                            draft.mealPreference === value && "gc-chip-active",
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor={`add-allergy-${ceremony.id}`}>
                      Allergy note (optional)
                    </Label>
                    <Input
                      id={`add-allergy-${ceremony.id}`}
                      value={draft.allergyNote}
                      onChange={(event) =>
                        updateAttendance(ceremony.id, {
                          allergyNote: event.target.value,
                        })
                      }
                      className="mt-1.5"
                      maxLength={200}
                    />
                  </div>
                </div>
              ) : null}
            </fieldset>
          );
        })}
      </div>

      <FormMessage message={message} tone={tone} />
      <Button type="button" disabled={pending || name.trim().length < 2} onClick={save}>
        {pending ? "Saving…" : "Save household"}
      </Button>
    </section>
  );
}
