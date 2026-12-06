import { createEventAction } from "@/actions/events";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

async function createEventFormAction(formData: FormData) {
  "use server";
  await createEventAction(formData);
}

export function CreateEventForm() {
  return (
    <form action={createEventFormAction} className="space-y-5">
      <div>
        <Label htmlFor="title">Event title</Label>
        <Input
          id="title"
          name="title"
          required
          placeholder="Ananya & Rohan’s wedding"
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="coupleNames">Couple names (optional)</Label>
        <Input
          id="coupleNames"
          name="coupleNames"
          placeholder="Ananya & Rohan"
          className="mt-1.5"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="city">City (optional)</Label>
          <Input id="city" name="city" placeholder="Delhi" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="startsOn">Wedding week start (optional)</Label>
          <Input id="startsOn" name="startsOn" type="date" className="mt-1.5" />
        </div>
      </div>
      <input type="hidden" name="includeDefaults" value="true" />
      <p className="text-sm text-[var(--muted)]">
        We will add Haldi, Mehendi, Sangeet, Wedding, and Reception. You can edit
        venues and times next.
      </p>
      <SubmitButton size="lg" pendingLabel="Creating…">
        Create wedding
      </SubmitButton>
    </form>
  );
}
