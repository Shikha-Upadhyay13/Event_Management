import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CreateEventForm } from "@/components/host/create-event-form";

export default async function NewEventPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/events/new");
  }

  return (
    <div className="-mx-4 -my-6 min-h-[calc(100vh-4rem)] w-[calc(100%+2rem)] lg:-mx-8 lg:-my-8 lg:w-[calc(100%+4rem)]">
      <div className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]/90 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 right-0 h-48 w-48 rounded-full bg-[var(--hero-glow)] blur-2xl"
        />
        <p className="relative text-xs font-medium tracking-[0.16em] text-[var(--accent-hover)] uppercase">
          New event
        </p>
        <h1 className="relative mt-2 font-[family-name:var(--font-display)] text-3xl tracking-tight sm:text-4xl">
          Create an event
        </h1>
        <p className="relative mt-2 max-w-2xl text-[var(--muted)]">
          Choose wedding, birthday, or corporate. We seed the right segments
          and an invite link you can share on WhatsApp.
        </p>
      </div>
      <div className="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <CreateEventForm />
      </div>
    </div>
  );
}
