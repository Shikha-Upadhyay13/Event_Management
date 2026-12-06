"use client";

import { useTransition } from "react";
import { createEventAction } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateEventForm() {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-5"
      action={(formData) => {
        startTransition(async () => {
          await createEventAction(formData);
        });
      }}
    >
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
      <Button type="submit" disabled={pending} size="lg">
        {pending ? "Creating…" : "Create wedding"}
      </Button>
    </form>
  );
}
