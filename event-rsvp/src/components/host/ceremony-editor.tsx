"use client";

import { useTransition } from "react";
import { updateCeremonyAction } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Ceremony = {
  id: string;
  label: string;
  venue: string | null;
  startsAt: Date | string | null;
};

function toLocalInput(value: Date | string | null) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CeremonyEditor({
  eventId,
  ceremonies,
}: {
  eventId: string;
  ceremonies: Ceremony[];
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      {ceremonies.map((ceremony) => (
        <form
          key={ceremony.id}
          className="grid gap-3 rounded-xl border border-[var(--border)] p-4 sm:grid-cols-4"
          action={(formData) => {
            startTransition(async () => {
              await updateCeremonyAction(formData);
            });
          }}
        >
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="ceremonyId" value={ceremony.id} />
          <div>
            <Label>Label</Label>
            <Input
              name="label"
              defaultValue={ceremony.label}
              className="mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Venue</Label>
            <Input
              name="venue"
              defaultValue={ceremony.venue ?? ""}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Starts at</Label>
            <Input
              name="startsAt"
              type="datetime-local"
              defaultValue={toLocalInput(ceremony.startsAt)}
              className="mt-1.5"
            />
          </div>
          <div className="sm:col-span-4">
            <Button type="submit" size="sm" variant="outline" disabled={pending}>
              Save {ceremony.label}
            </Button>
          </div>
        </form>
      ))}
    </div>
  );
}
