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
          <h1 className="landing-rise landing-rise-delay-1 mt-5 max-w-2xl font-[family-name:var(--font-display)] text-3xl leading-[1.15] text-[var(--ink)] sm:text-4xl lg:text-[2.75rem]">
            End-to-end event planning — from gather count to a successful day.
          </h1>
          <p className="landing-rise landing-rise-delay-2 mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
            Built for hosts and event planners. Start with accurate guest and
            meal counts, then plan rituals, vendors, and timelines in one
            workspace — without making guests create accounts.
          </p>
          <div className="landing-rise landing-rise-delay-3 mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg" className="landing-cta">
              <Link href={primaryHref}>
                {session ? "Create an event" : "Start planning free"}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="landing-cta">
              <Link href={secondaryHref}>
                {session ? "Open workspace" : "Planner login"}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        id="journey"
        className="landing-section-ink scroll-mt-24 relative overflow-hidden"
      >
        <div className="landing-section-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            The journey
          </p>
          <h2 className="mt-3 max-w-3xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--surface)] sm:text-4xl">
            Gather count is the beginning — planning makes the event succeed
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
            Most families still invite on WhatsApp, guess headcount, scramble
            for vendors, and juggle rituals on scattered notes. GatherCount
            closes that loop: guest intent first, then rituals, vendors, and
            timing in one place.
          </p>
          <ol className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                step: "01",
                title: "Gather count",
                body: "Household RSVPs with ceremony attendance and meal preference — veg, non-veg, Jain, kids — so the caterer gets real plates.",
              },
              {
                step: "02",
                title: "Plan rituals",
                body: "Map Haldi, Mehendi, Sangeet, Wedding, Reception — or birthday and corporate segments — with venues and times that stay aligned.",
              },
              {
                step: "03",
                title: "Bring vendors in",
                body: "Match photographers, décor, and catering partners to your city, budget, and live plate counts instead of endless Instagram DMs.",
              },
              {
                step: "04",
                title: "Run the day",
                body: "Keep digests, co-hosts, and an assistant on the same event so timing, counts, and decisions stay in sync until the last plate is served.",
              },
            ].map((item) => (
              <li
                key={item.step}
                className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
              >
                <p className="font-[family-name:var(--font-display)] text-sm tracking-[0.2em] text-[var(--accent)]">
                  {item.step}
                </p>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--surface)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/65">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="platform"
        className="landing-section-warm scroll-mt-24 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-0 opacity-50">
          <Image
            src="/marketing/landing-planning.jpg"
            alt=""
            fill
            className="object-cover object-center"
            sizes="100vw"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, color-mix(in srgb, var(--background) 92%, transparent) 0%, color-mix(in srgb, var(--background) 78%, transparent) 45%, color-mix(in srgb, var(--background) 55%, transparent) 100%)",
            }}
          />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            Platform
          </p>
          <h2 className="mt-3 max-w-3xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
            One workspace for hosts and event planners
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
            Whether you are the family hosting or the planner coordinating
            vendors, GatherCount keeps guest answers, ritual plans, and vendor
            shortlists attached to the same event.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Accurate guest loop",
                body: "Public WhatsApp invites, household replies, per-ritual attendance, and meal prefs — no guest accounts.",
              },
              {
                title: "Ritual & timeline planning",
                body: "Seed wedding ceremonies or event segments, set venues and times, and keep every function visible in one shell.",
              },
              {
                title: "Catering you can trust",
                body: "Live plate counts, walk-in buffer, CSV export, and digests your kitchen team can actually use.",
              },
              {
                title: "Vendor discovery & match",
                body: "Curated directory shortlisted against city, budget band, and the peak plates your RSVPs already prove.",
              },
              {
                title: "Team collaboration",
                body: "Invite co-hosts as owners, editors, or viewers so family and planners share one source of truth.",
              },
              {
                title: "Grounded assistant",
                body: "Ask about replies, plate counts, and vendor matches from your real event data — not invented guests.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/92 px-5 py-6 shadow-[var(--shadow-md)] backdrop-blur-sm"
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
        className="landing-section-ink scroll-mt-24 relative overflow-hidden"
      >
        <div className="landing-section-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            Any event
          </p>
          <h2 className="mt-3 max-w-3xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--surface)] sm:text-4xl">
            Weddings, birthdays, corporate — same planning spine
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
            Different rituals, same need: know who is coming, what they eat, who
            is supplying, and when each moment starts.
          </p>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              {
                title: "Wedding",
                body: "Multi-ritual flow — Mehendi, Sangeet, Wedding, Reception — with different guest mixes and vendors per function.",
                tone: "from-[#0f6b5c]/40 to-transparent",
              },
              {
                title: "Birthday",
                body: "Welcome, cake, dinner blocks with household RSVPs and a clean plate count for home or venue catering.",
                tone: "from-[#c9832a]/35 to-transparent",
              },
              {
                title: "Corporate",
                body: "Agenda segments for offsites and dinners — attendance, meals, and vendor shortlists without spreadsheet chase.",
                tone: "from-[#4a6fa5]/40 to-transparent",
              },
            ].map((item) => (
              <div
                key={item.title}
                className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${item.tone} p-6`}
              >
                <h3 className="font-[family-name:var(--font-display)] text-2xl text-[var(--surface)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section-warm border-t border-[var(--border)]">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
              Why gather count first
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
              Stop guessing before you plan everything else
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-[var(--muted)]">
              Over-ordering starts with vague headcounts. Lock guest intent and
              meal mix early — then rituals, vendors, and timing have numbers
              they can trust.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[var(--foreground)]">
              {[
                "Per-ceremony confirmed and maybe counts",
                "Meal mix split the way kitchens actually cook",
                "CSV and WhatsApp digests for planners and caterers",
              ].map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                  {line}
                </li>
              ))}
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
        className="landing-section-ink scroll-mt-24 relative overflow-hidden"
      >
        <div className="landing-section-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-sm font-medium tracking-[0.16em] text-[var(--accent)] uppercase">
            For hosts & planners
          </p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--surface)] sm:text-4xl">
            Free to plan. Guests never pay.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/70">
            Sign in as a host or event planner, create events, invite your team,
            and run the full loop — gather count through vendors and timing —
            without charging your guests an account.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              "Planner workspace + optional 2FA",
              "Rituals, catering sheet, vendor match",
              "Co-hosts for family and vendor ops",
            ].map((line) => (
              <div
                key={line}
                className="rounded-2xl border border-white/10 bg-white/5 px-5 py-5 text-sm font-medium text-[var(--surface)] backdrop-blur-sm"
              >
                {line}
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" className="landing-cta">
              <Link href={primaryHref}>
                {session ? "Create an event" : "Create planner account"}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="landing-cta border-white/25 bg-transparent !text-[var(--surface)] hover:border-white/40 hover:bg-white/10 hover:!text-[var(--surface)]"
            >
              <Link href={secondaryHref}>
                {session ? "Open workspace" : "Planner login"}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-lg text-[var(--ink)]">
              GatherCount
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              End-to-end event planning for hosts and planners
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-[var(--muted)]">
            <Link href="/#journey" className="hover:text-[var(--foreground)]">
              Journey
            </Link>
            <Link href="/#platform" className="hover:text-[var(--foreground)]">
              Platform
            </Link>
            <Link href="/login" className="hover:text-[var(--foreground)]">
              Planner login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
