import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const session = await auth();
  const primaryHref = session ? "/events/new" : "/login";
  const secondaryHref = session ? "/dashboard" : "/login";

  return (
    <div className="landing-page">
      <section className="relative isolate min-h-[calc(100vh-4rem)] overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/marketing/landing-hero.jpg"
            alt="Warm reception table set for an evening gathering"
            fill
            priority
            className="landing-hero-media object-cover object-center"
            sizes="100vw"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, color-mix(in srgb, var(--background) 92%, transparent) 0%, color-mix(in srgb, var(--background) 78%, transparent) 38%, color-mix(in srgb, var(--background) 28%, transparent) 68%, transparent 100%), linear-gradient(180deg, transparent 55%, color-mix(in srgb, var(--background) 70%, transparent) 100%)",
            }}
          />
        </div>

        <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col justify-center px-4 py-16 sm:px-6 lg:py-20">
          <p className="landing-rise font-[family-name:var(--font-display)] text-4xl tracking-tight text-[var(--ink)] sm:text-5xl lg:text-6xl">
            GatherCount
          </p>
          <h1 className="landing-rise landing-rise-delay-1 mt-5 max-w-xl font-[family-name:var(--font-display)] text-3xl leading-[1.15] text-[var(--ink)] sm:text-4xl lg:text-[2.75rem]">
            Know who is coming — and what they will eat — before you tell the
            caterer.
          </h1>
          <p className="landing-rise landing-rise-delay-2 mt-5 max-w-md text-lg leading-relaxed text-[var(--muted)]">
            One WhatsApp invite. Household replies. A live catering sheet for
            weddings, birthdays, and corporate gatherings.
          </p>
          <div className="landing-rise landing-rise-delay-3 mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg" className="landing-cta">
              <Link href={primaryHref}>
                {session ? "Create an event" : "Start free as a host"}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="landing-cta">
              <Link href={secondaryHref}>
                {session ? "Open workspace" : "Host login"}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface)]/70">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            How it works
          </p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
            From invite to plate count in three steps
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              {
                step: "01",
                title: "Create the event",
                body: "Pick wedding, birthday, or corporate. We seed the right segments and a shareable invite link.",
              },
              {
                step: "02",
                title: "Share on WhatsApp",
                body: "Guests never sign up. One household replies for attendance and meal preference.",
              },
              {
                step: "03",
                title: "Send the caterer real numbers",
                body: "Watch veg, non-veg, Jain, and kids counts update live — then export CSV or copy a digest.",
              },
            ].map((item) => (
              <li key={item.step} className="landing-step">
                <p className="font-[family-name:var(--font-display)] text-sm tracking-[0.2em] text-[var(--accent)]">
                  {item.step}
                </p>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-[var(--muted)] leading-relaxed">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-[var(--border)]">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
              Live catering sheet
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
              Stop guessing the headcount
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-[var(--muted)]">
              Every reply lands in a sheet you can trust — with a buffer for
              walk-ins when you need it.
            </p>
          </div>

          <div className="landing-sheet relative overflow-hidden rounded-[1.75rem] border border-[var(--border)] bg-[var(--ink)] p-7 text-[var(--surface)] shadow-[var(--shadow-md)] sm:p-9">
            <div
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 18% 18%, #0f6b5c 0%, transparent 36%), radial-gradient(circle at 88% 72%, #c9832a 0%, transparent 28%)",
              }}
            />
            <div className="relative">
              <p className="text-sm tracking-[0.18em] text-white/65 uppercase">
                Reception
              </p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-3xl sm:text-4xl">
                214 confirmed
              </p>
              <dl className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
                {[
                  ["Veg", "128"],
                  ["Non-veg", "62"],
                  ["Jain", "18"],
                  ["+7% guarantee", "229"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-2xl bg-white/10 px-4 py-4 backdrop-blur-[2px]"
                  >
                    <dt className="text-sm text-white/65">{label}</dt>
                    <dd className="mt-1 font-[family-name:var(--font-display)] text-3xl">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface)]/70">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-20 sm:px-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h2 className="font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
              Free for hosts. Built for WhatsApp invites.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
              Create events, collect RSVPs, match vendors to your plate count,
              and invite co-hosts — without charging your guests an account.
            </p>
          </div>
          <Button asChild size="lg" className="landing-cta shrink-0">
            <Link href={primaryHref}>
              {session ? "Create an event" : "Start free as a host"}
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-[var(--muted)] sm:px-6">
          <p className="font-[family-name:var(--font-display)] text-base text-[var(--ink)]">
            GatherCount
          </p>
          <p>RSVP · catering counts · curated vendors</p>
        </div>
      </footer>
    </div>
  );
}
