import { joinSegmentLabels } from "@/lib/guest-nudge";

export type RsvpAttendanceChoice = "YES" | "NO" | "MAYBE" | "";

export type RsvpDraft = {
  attending: RsvpAttendanceChoice;
  mealPreference: string;
};

export function blankRsvpDrafts(
  ceremonyIds: string[],
): Record<string, RsvpDraft> {
  return Object.fromEntries(
    ceremonyIds.map((id) => [
      id,
      { attending: "" as const, mealPreference: "" },
    ]),
  );
}

export function unansweredRsvpLabels(
  ceremonies: Array<{ id: string; label: string }>,
  drafts: Record<string, RsvpDraft | undefined>,
): string[] {
  return ceremonies
    .filter((ceremony) => !drafts[ceremony.id]?.attending)
    .map((ceremony) => ceremony.label);
}

export function comingWithoutMealLabels(
  ceremonies: Array<{ id: string; label: string }>,
  drafts: Record<string, RsvpDraft | undefined>,
): string[] {
  return ceremonies
    .filter((ceremony) => {
      const draft = drafts[ceremony.id];
      return draft?.attending === "YES" && !draft.mealPreference;
    })
    .map((ceremony) => ceremony.label);
}

/** First blocking message before the guest can leave the ceremonies step. */
export function rsvpCeremoniesStepError(
  ceremonies: Array<{ id: string; label: string }>,
  drafts: Record<string, RsvpDraft | undefined>,
): string | null {
  const unanswered = unansweredRsvpLabels(ceremonies, drafts);
  if (unanswered.length > 0) {
    return `Choose an answer for ${joinSegmentLabels(unanswered)}.`;
  }
  const missingMeal = comingWithoutMealLabels(ceremonies, drafts);
  if (missingMeal.length > 0) {
    return `Choose a meal for ${joinSegmentLabels(missingMeal)}.`;
  }
  return null;
}
