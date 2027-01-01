"use client";

import { useMemo, useState, useTransition } from "react";
import { updateGuestAttendancesAction } from "@/actions/guest-responses";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type MealPreference = "VEG" | "NON_VEG" | "JAIN" | "CHILD" | "OTHER";
type Attending = "YES" | "NO" | "MAYBE";

type Ceremony = {
  id: string;
  label: string;
  sortOrder: number;
};

type AttendanceDraft = {
  attending: Attending | "";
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

export function GuestAttendancesForm({
  responseId,
  ceremonies,
  initialAttendances,
}: {
  responseId: string;
  ceremonies: Ceremony[];
  initialAttendances: Array<{
    ceremonyId: string;
    attending: Attending;
    mealPreference: MealPreference | null;
    allergyNote: string | null;
  }>;
}) {
  const initialMap = useMemo(() => {
    const map: Record<string, AttendanceDraft> = {};
    for (const ceremony of ceremonies) {
      const existing = initialAttendances.find(
        (row) => row.ceremonyId === ceremony.id,
      );
      map[ceremony.id] = {
        attending: existing?.attending ?? "",
        mealPreference: existing?.mealPreference ?? null,
        allergyNote: existing?.allergyNote ?? "",
      };
    }
    return map;
  }, [ceremonies, initialAttendances]);

  const [attendance, setAttendance] = useState(initialMap);
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "error">("success");
  const [pending, startTransition] = useTransition();

  function updateAttendance(
    ceremonyId: string,
    patch: Partial<AttendanceDraft>,
  ) {
    setAttendance((prev) => {
      const current = prev[ceremonyId] ?? {
        attending: "" as const,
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

  function save() {
    const answered = ceremonies.flatMap((ceremony) => {
      const draft = attendance[ceremony.id];
      if (!draft?.attending) return [];
      return [
        {
          ceremonyId: ceremony.id,
          attending: draft.attending,
          mealPreference:
            draft.attending === "YES" ? draft.mealPreference : null,
          allergyNote:
            draft.attending === "YES" ? draft.allergyNote.trim() : "",
        },
      ];
    });
    if (answered.length === 0) {
      setTone("error");
      setMessage("Choose an answer for at least one segment.");
      return;
    }
    const missingMeal = answered.find(
      (row) => row.attending === "YES" && !row.mealPreference,
    );
    if (missingMeal) {
      const label =
        ceremonies.find((ceremony) => ceremony.id === missingMeal.ceremonyId)
          ?.label ?? "that segment";
      setTone("error");
      setMessage(`Choose a meal for ${label}.`);
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const result = await updateGuestAttendancesAction({
        responseId,
        attendances: answered,
      });
      if (result?.error) {
        setTone("error");
        setMessage(result.error);
        return;
      }
      setTone("success");
      setMessage(result?.message ?? "Attendance saved");
    });
  }

  return (
    <section className="gc-panel space-y-4 p-5">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Ceremony replies
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Correct yes / maybe / no, meals, and allergy notes. Segments with no
          answer stay blank until you choose. Catering counts update after you
          save.
        </p>
      </div>

      <div className="space-y-3">
        {ceremonies.map((ceremony) => {
          const draft = attendance[ceremony.id]!;
          return (
            <fieldset
              key={ceremony.id}
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <legend className="px-1 text-sm font-semibold">
                {ceremony.label}
                {!draft.attending ? (
                  <span className="ml-2 text-xs font-medium text-[var(--muted)]">
                    No answer
                  </span>
                ) : null}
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
                    <Label htmlFor={`host-allergy-${ceremony.id}`}>
                      Allergy note (optional)
                    </Label>
                    <Input
                      id={`host-allergy-${ceremony.id}`}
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
      <Button type="button" disabled={pending} onClick={save}>
        {pending ? "Saving…" : "Save attendance"}
      </Button>
    </section>
  );
}
