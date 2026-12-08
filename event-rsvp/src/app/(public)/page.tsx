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
                "linear-gradient(105deg, color-mix(in srgb, var(--background) 94%, transparent) 0%, color-mix(in srgb, var(--background) 82%, transparent) 36%, color-mix(in srgb, var(--background) 28%, transparent) 68%, transparent 100%), linear-gradient(180deg, transparent 55%, color-mix(in srgb, var(--background) 72%, transparent) 100%)",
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
          <p className="landing-rise landing-rise-delay-2 mt-5 max-w-lg text-lg leading-relaxed text-[var(--muted)]">
            One WhatsApp invite. Household replies with attendance and meal
            preference. You get a live catering sheet — free for hosts.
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
          <p className="landing-rise landing-rise-delay-3 mt-5 text-sm text-[var(--muted)]">
            Guests never create an account. Hosts can invite co-hosts later.
          </p>
        </div>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--surface)]/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            How it works
          </p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
            From invite to plate count in three steps
          </h2>
          <p className="mt-4 max-w-2xl text-[var(--muted)] leading-relaxed">
            Built for Indian celebrations where one household often answers for
            parents, kids, and relatives — and the caterer needs veg / non-veg /
            Jain / child numbers, not a vague headcount.
          </p>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              {
                step: "01",
                title: "Create the event",
                body: "Pick wedding, birthday, or corporate. GatherCount seeds the right segments (mehendi, sangeet, reception — or birthday cake cut, or agenda blocks) and gives you a public invite link.",
              },
              {
                step: "02",
                title: "Share on WhatsApp",
                body: "Send one link. Guests open the card, reply for the household, and choose attendance plus meal preference. No app install. No guest login.",
              },
              {
                step: "03",
                title: "Hand the caterer real numbers",
                body: "Watch confirmed plates update live, add a walk-in buffer, export CSV, or copy a WhatsApp digest for your planner and kitchen team.",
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

      <section
        id="features"
        className="scroll-mt-24 border-t border-[var(--border)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            Features
          </p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
            Everything a host needs after the invite goes out
          </h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Household RSVPs",
                body: "One reply covers party size, who is coming to which segment, and meal choice — so your sheet stays accurate.",
              },
              {
                title: "Live catering sheet",
                body: "Veg, non-veg, Jain, and child counts by ceremony, plus a configurable buffer before you lock the guarantee.",
              },
              {
                title: "WhatsApp-ready digests",
                body: "Copy a summary, open wa.me, email yourself, or optionally send via WhatsApp Cloud API when configured.",
              },
              {
                title: "Invite posters",
                body: "Themeable invite cards guests open on their phone, with optional AI poster generation when Gemini is set.",
              },
              {
                title: "Curated vendors",
                body: "Browse a hand-picked directory and match vendors to your city, budget band, and peak plate count.",
              },
              {
                title: "Co-hosts & assistant",
                body: "Invite editors or viewers to the same event, and ask the grounded assistant about your replies and catering.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 px-5 py-6 shadow-[var(--shadow-sm)]"
              >
                <h3 className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)]">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  {feature.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="events"
        className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--surface)]/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            Event types
          </p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
            Templates that match how you actually host
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Wedding",
                body: "Multi-ceremony flow with mehendi, sangeet, wedding, and reception-style segments. Perfect when each function has a different guest mix.",
              },
              {
                title: "Birthday",
                body: "Simpler segments for party blocks — welcome, cake, dinner — with the same household RSVP and meal preferences.",
              },
              {
                title: "Corporate",
                body: "Agenda-style segments for offsites and dinners, so ops can track attendance and plate counts without a spreadsheet chase.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-[var(--border)] bg-[var(--background)]/60 px-5 py-6"
              >
                <h3 className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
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
              walk-ins when you need it. Share the numbers with your caterer the
              same afternoon.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[var(--foreground)]">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                Per-ceremony confirmed and maybe counts
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                Meal mix split the way kitchens actually cook
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                CSV export ready for planner or WhatsApp paste
              </li>
            </ul>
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

      <section
        id="pricing"
        className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--surface)]/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            Pricing
          </p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
            Free for hosts
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
            GatherCount is free while you plan. Guests never pay and never make
            an account. Optional AI posters and WhatsApp Cloud sends only need
            your own API keys if you want them.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              "Unlimited events & household replies",
              "Catering sheet + CSV export",
              "Vendor match + co-host roles",
            ].map((line) => (
              <div
                key={line}
                className="rounded-2xl border border-[var(--border)] bg-[var(--background)]/50 px-5 py-5 text-sm font-medium text-[var(--foreground)]"
              >
                {line}
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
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

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-lg text-[var(--ink)]">
              GatherCount
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              RSVP · catering counts · curated vendors
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-[var(--muted)]">
            <Link href="/#how-it-works" className="hover:text-[var(--foreground)]">
              How it works
            </Link>
            <Link href="/#features" className="hover:text-[var(--foreground)]">
              Features
            </Link>
            <Link href="/login" className="hover:text-[var(--foreground)]">
              Host login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
