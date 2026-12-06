import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const session = await auth();

  return (
    <section className="grid gap-10 py-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          GatherCount
        </p>
        <h1 className="mt-3 max-w-xl font-[family-name:var(--font-display)] text-4xl leading-tight text-[var(--ink)] sm:text-5xl">
          Know who is coming — and what they will eat — before you tell the caterer.
        </h1>
        <p className="mt-5 max-w-lg text-lg text-[var(--muted)]">
          Build a digital wedding card for Haldi, Mehendi, Sangeet, Wedding, and
          Reception. Guests reply once for the household. You get a live catering
          sheet instead of a guessed headcount.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href={session ? "/events/new" : "/login"}>
              {session ? "Create a wedding" : "Start free as a host"}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={session ? "/dashboard" : "/login"}>Host dashboard</Link>
          </Button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--ink)] p-8 text-[var(--surface)]">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #0f6b5c 0%, transparent 35%), radial-gradient(circle at 80% 70%, #c9832a 0%, transparent 30%)",
          }}
        />
        <div className="relative space-y-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/70">
            Sample catering view
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl">
            Reception · 214 confirmed
          </h2>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-white/10 p-4">
              <dt className="text-white/70">Veg</dt>
              <dd className="mt-1 text-2xl font-semibold">128</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <dt className="text-white/70">Non-veg</dt>
              <dd className="mt-1 text-2xl font-semibold">62</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <dt className="text-white/70">Jain</dt>
              <dd className="mt-1 text-2xl font-semibold">18</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <dt className="text-white/70">+7% guarantee</dt>
              <dd className="mt-1 text-2xl font-semibold">229</dd>
            </div>
          </dl>
          <p className="text-sm text-white/70">
            Guests never create an account. One WhatsApp link is enough.
          </p>
        </div>
      </div>
    </section>
  );
}
