# GatherCount

Wedding RSVP + catering counts for hosts. Guests answer from a public link; hosts get live plate counts, digests, a grounded assistant, and a curated vendor directory.

For the product story (problem → solution → roadmap), see the [repo root README](../README.md).

**Production:** [gathercount.vercel.app](https://gathercount.vercel.app)

---

## Problem (short)

Hosts invite relatives over WhatsApp or with cards, then guess headcount and veg/non-veg mix for the caterer. That guess becomes waste and overspend. Vendor discovery stays disconnected from those numbers.

## Solution (short)

GatherCount captures **per-ceremony household RSVPs** (attendance + meal preference), turns them into a **catering sheet** hosts can export or share, and adds a **hand-curated vendor list** (Delhi first) — without forcing guests to create accounts.

---

## Stack

- Next.js 15 (App Router) + TypeScript
- PostgreSQL + Prisma (Neon in production)
- Auth.js (username + password, optional Google) + optional TOTP 2FA
- Tailwind CSS + shared UI primitives
- Groq-backed assistant; optional Gemini poster generation
- GitHub Actions CI; optional Sentry

---

## Local setup

### 1. Prerequisites

- Node.js 22+
- Docker (for local Postgres) **or** a Neon/Supabase Postgres URL

### 2. Install

```bash
cd event-rsvp
npm install
cp .env.example .env
```

Generate an auth secret:

```bash
openssl rand -base64 32
```

Put it in `.env` as `AUTH_SECRET`.

### 3. Database

```bash
docker compose up -d
npx prisma migrate deploy
npx prisma generate
npm run db:seed
```

Optional vendors-only seed:

```bash
npm run db:seed:vendors
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Host login uses a **username and password**. After `npm run db:seed`, sign in as `demo` / `demo-host-local` (override with `SEED_HOST_PASSWORD`). New hosts can register at `/register`.

If you already have a passwordless account from an earlier deploy, set `AUTH_BOOTSTRAP_EMAIL` (or `AUTH_BOOTSTRAP_USERNAME`) and `AUTH_BOOTSTRAP_PASSWORD` on the host, sign in once, then remove those vars. While still signed in you can also set a password in Settings.

Optional env:

- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` — Google sign-in
- `AUTH_ALLOW_REGISTER=false` — block new host sign-ups
- `AUTH_RESEND_KEY` + `EMAIL_FROM` — email digests and security alerts
- `GROQ_API_KEY` — Assistant
- `GEMINI_API_KEY` — AI invite posters
- `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` — error tracking
- `NEXT_PUBLIC_APP_URL` — public base URL for invite links

---

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local app |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests |
| `npm run db:migrate` | Create/apply migrations (dev) |
| `npm run db:migrate:deploy` | Apply migrations (CI/prod) |
| `npm run db:seed` | Demo wedding + sample RSVP + vendors |
| `npm run db:seed:vendors` | Upsert curated Delhi vendors |

---

## Product routes

| Route | Who |
|-------|-----|
| `/` | Marketing |
| `/login` | Host username + password |
| `/register` | Create a host account |
| `/login/2fa` | TOTP challenge when 2FA is enabled |
| `/dashboard` | Host event list |
| `/events/new` | Create wedding + default ceremonies |
| `/events/[id]` | Ceremonies, invite, catering, replies |
| `/i/[token]` | Public guest RSVP (no login) |
| `/people` | Household search |
| `/assistant` | Grounded host chat |
| `/vendors` | Curated vendor directory |
| `/vendors/match` | Match vendors to live RSVP counts |
| `/vendors/[slug]` | Vendor detail + contact |
| `/settings` | Profile, appearance, auth, 2FA, security |
| `/api/og/[token]` | Dynamic invite poster |

---

## Deploy (Vercel + Neon)

1. Create a Neon Postgres database (`DATABASE_URL` + unpooled URL for Prisma).
2. Import the GitHub repo into Vercel; set **Root Directory** to `event-rsvp`.
3. Set env vars: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and optional auth/AI keys.
4. Build runs migrate + vendor seed + `next build` (see `vercel.json`).
5. Optional: Sentry DSN env vars.

---

## Security notes

- Guests never authenticate; invite tokens are cryptographically random. The marketing site and `/i/…` invite stay public so guests can RSVP.
- Host workspace routes require a signed-in username and password (or optional Google). Passwordless “continue without email” login is removed.
- Existing host cookies from before this login change are rejected. Everyone must sign in again with username and password. Change `AUTH_SESSION_EPOCH` later to sign out every device.
- Host mutations check event access (OWNER / EDITOR / VIEWER via EventMember) on every server action.
- Public RSVP submits are rate-limited per IP + token.
- Zod validates writes.
- Optional authenticator 2FA gates the host workspace after sign-in.

---

## Ops (v5)

- **Team tab** on each event: invite co-hosts by email (they must already have signed in). Roles: OWNER, EDITOR, VIEWER.
- **WhatsApp digests**: copy text, open `wa.me`, email yourself, or optionally send via Meta Cloud API when `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID` are set.

## Timeline (v6)

- **Timeline tab**: day-grouped run-of-day with start/end times, venues, host notes, and live confirmed/maybe headcounts.
- **Ceremonies editor**: set `endsAt` and host notes; copy or WhatsApp-share the run-of-day sheet.
- Guest RSVP shows ceremony start time when set.

## Agenda shape (v7)

- Add custom segments, remove extras (keeps at least one), and reorder with Up/Down.
- RSVP, catering, and Timeline follow the updated ceremony list.

## Vendor roster (v8)

- Pin vendors from Match or vendor detail onto an event (whole event or a segment).
- **Vendors** tab on the event workspace: reassign segment or remove.
- Timeline chips and copy/WhatsApp run-of-day include pinned vendors.

## Coordinator brief (v9)

- Timeline **Copy brief** / **Share brief on WhatsApp** builds an internal pack: schedule, headcounts, vendor dial list with host notes, and day-of team contacts.
- Plain **Copy run-of-day** stays the lighter schedule share without vendor notes.

## Day-of readiness (v10)

- Overview and Timeline show a readiness score computed from times, venues, invite, replies, catering, vendors, and team.
- Each row jumps to the related tab; copy/WhatsApp the checklist summary.

## Archive events (v11)

- Owners can archive an event from Overview (closes guest invite) or restore it later.
- Dashboard splits **Active** and **Archived**; archived events are read-only until restored.

## WhatsApp Cloud setup (v12)

- **Settings → Integrations**: Cloud API status, env checklist, device digest phone, rate-limited test send.
- Event digests still work via Copy / wa.me without Cloud credentials (`WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID`).

## Account deletion (v13)

- **Settings → Security → Danger zone**: type email, acknowledge cascade impact, 2FA code if enabled, then permanent delete + sign-out.
- Deletes hosted events and their guest RSVPs; removes memberships on shared events (those events remain).
- Restoring an archived event also reopens the guest invite.

## Host transfer (v14)

- Primary host can transfer `hostId` to an editor/owner co-host from the Team tab.
- Previous host stays as an editor; transfer before account deletion if the event should survive.

## Synced preferences (v15)

- Settings notification toggles and digest phone save to `User.preferences` (JSON) and mirror on-device.
- Reply digest email and assistant starter tips honor the account prefs.

## Security alerts (v16)

- When `emailSecurityAlerts` is on and Resend is configured, email the account for 2FA enable/disable and primary host transfer (outgoing + incoming).
- Delivery is best-effort — security actions still succeed if mail is skipped or fails.

## Dashboard search (v17)

- `/dashboard?q=` filters accessible events by title, city, or couple/host names (case-insensitive).
- Active and Archived sections both respect the query; clear search returns the full list.

## Account theme (v18)

- Appearance theme saves to `User.preferences` and mirrors `gc-theme` on-device.
- Host layout hydrates account theme when the JSON already has a `theme` key; otherwise the device theme stays until the host picks one in Settings.

## Edit event details (v19)

- Overview lets editors update title, people names, city, and `startsOn` after create.
- Archived / view-only events show the same fields as a read-only summary.
- Day-of readiness “Event date” now opens Overview instead of bouncing to Ceremonies.

## Guest-list CSV (v20)

- Replies tab downloads a household guest list CSV (`/events/[id]/replies/export`).
- Rows are one per attendance (name, phone, party size, notes, ceremony, meal, allergy).

## Guest WhatsApp nudge (v21)

- Replies and People detail open a prefilled `wa.me` check-in when the household left a phone.
- Message includes the invite link so guests can update attendance or meals — no Cloud blast required.

## Guest calendar (v22)

- After RSVP, guests can download a `.ics` calendar for segments they marked attending (with a start time).
- File opens in Apple Calendar, Google Calendar, Outlook, and similar apps.

## Host calendar (v23)

- Share bar and Invite tab download a `.ics` for all timed ceremonies (uses `endsAt` when set).
- Appears once at least one segment has a start time.

## Allergy rollup (v24)

- Catering tab lists allergy / dietary notes from yes/maybe households.
- Copy sheet / WhatsApp include plate counts plus the allergy list; CSV export appends an allergies section.

## Maybe chase (v25)

- Replies tab filters households by Yes / Maybe / No on any segment.
- Copy a check-in contact list, or open sequential prefilled `wa.me` nudges for filtered guests with phones.

## Delete guest reply (v26)

- Editors can delete a household RSVP from Replies or People detail (confirm required).
- Cascades ceremony attendances; catering counts and allergy rollups refresh after delete.
- Blocked on archived events until restored.

## Edit guest contact (v27)

- People detail lets editors update household name, phone, party size, and notes.
- Phone uniqueness is checked per invite so WhatsApp nudges stay pointed at the right guest.
- Blocked on archived / view-only access.

## Edit guest attendance (v28)

- People detail lets editors set Coming / Maybe / Can’t make it per segment, plus meal preference and allergy note.
- Replaces ceremony attendance rows so catering counts and allergy rollups refresh after save.
- Viewers still see a read-only ceremony list.

## Add household reply (v29)

- Replies tab “Add household” records name, phone, party size, notes, and per-segment attendance without the public invite.
- Attaches to the event invite; phone uniqueness matches guest RSVP; redirects to People detail after save.
- Blocked on archived events or when no invite / segments exist.

## Guest-list CSV import (v30)

- Replies tab imports the same guest-list CSV that Download CSV produces.
- Groups rows into households; matching phones update existing replies. Missing segments stay unanswered (see v51).
- Coming rows need a meal; unknown ceremony labels are rejected.

## Replies search (v31)

- Replies tab searches household name or phone digits, composed with Yes / Maybe / No chips.
- Phone is shown on each row so a match is visible; nudge and copy-list actions use the filtered set.

## Other plates (v32)

- Catering table and Copy / WhatsApp sheet include Other and Unspecified meal counts alongside Veg / Non-veg / Jain / Child.
- Vendor match meal mix and assistant catering context include the same Other / Unspecified totals.

## Multi-day events (v33)

- Optional **End date** on create and in Event details (editors); validated so it cannot precede the start, and requires a start date.
- Dashboard cards, the event header, and the read-only details view show ranges like `14–18 Dec 2026`.
- Assistant context includes `endsOn`.

## Draft events (v34)

- **Save as draft** on create keeps the guest link closed; the event shows a Draft badge on the dashboard and workspace.
- Editors can **Publish and open replies** or **Move to draft** from Overview; both toggle the invite together with the status.
- Opening replies manually in the invite editor is blocked while the event is a draft (or archived). Restoring from archive still returns an event to active.

## Reply-by deadline (v35)

- Optional **Reply by** date on the invite (new `Invite.replyBy` column, migration `202612210001_invite_reply_by`).
- Guests see "Please reply by …"; lookups and submissions close automatically at the end of that day (IST). After it passes the card shows "Replies are closed — the reply deadline was …".
- Host overview and invite panel show "Accepting replies until …" or "Closed — deadline …". The deadline must not be after the event start. Hosts can still edit households after the deadline.

## Duplicate event (v36)

- Editors can **Duplicate as draft** from Overview to reuse a plan (e.g. next year's event or a sibling's wedding).
- Copies title (as "… (copy)"), type, people, city, buffer, segments with venues and host notes, and the invite message, poster, and household limit; a fresh guest link is generated and kept closed.
- Does not copy guests, replies, vendor pins, team members, dates, segment times, or the reply-by deadline. The caller becomes the owner of the copy.

## Household limit (v37)

- Optional **Max people per household** on the Invite tab (new `Invite.maxPartySize` column, migration `202612220001_invite_max_party_size`). Blank means no host limit (the existing ceiling of 30 still applies).
- The guest form caps the party-size input, shows "Up to N people per reply", and the server rejects larger submissions so the cap can't be bypassed.
- Editors can still record or edit any household size from Replies and People; the cap only applies to the public invite.

## Venue capacity (v38)

- Optional **Venue capacity** (seats) per segment in the Ceremonies editor (new `Ceremony.capacity` column, migration `202612220002_ceremony_capacity`).
- Timeline shows `confirmed / capacity seats` per segment and warns when it is nearly full (≥90% confirmed), could overflow if every maybe says yes, or is over capacity on confirmed guests alone.
- Copy run-of-day / coordinator brief include `cap N` and any over / maybe-over warning. Duplicate event copies capacities. Guests are never blocked — this is a host-side heads-up only.

## Reply-by reminders (v39)

- Host Overview invite card shows the countdown: `Accepting replies until 10 Dec 2026 · 9 days left`, `1 day left`, or `Last day to reply`.
- Replies tab shows the same countdown. WhatsApp check-ins, People WhatsApp links, and the copied check-in list include `Please reply by …` while the deadline is still open.
- After the deadline the reminder line is omitted and guest replies stay closed as in v35. Hosts can still edit households.

## Catering capacity (v40)

- Catering sheet table, Copy / WhatsApp, and CSV export show each segment’s venue capacity from v38 (blank when unset).
- Over / maybe-over / nearly-full warnings appear under the ceremony name on the Catering tab, and in the copied sheet when a warning applies.
- Assistant catering context includes `capacity` so it can reason about seats vs plates.

## Capacity readiness (v41)

- Day-of readiness adds **Venue seats vs replies**. Segments with no capacity stay optional and do not lower the score.
- If any segment with a capacity is nearly full, could overflow on maybes, or is over capacity on confirmed guests, the checklist warns and opens the Catering tab.
- Copy / WhatsApp readiness summary includes the same line.

## Dashboard reply status (v42)

- Event cards on `/dashboard` show household reply counts.
- Active cards also show `Invite open`, the reply-by countdown (`Invite open · 3 days left`), or the closed-deadline label. Draft cards show `Draft — invite closed`.

## Replies segment filter (v43)

- Replies tab adds an **Any segment** picker next to the Yes / Maybe / No chips (shown when the event has more than one segment).
- Picking a segment scopes the status to that ceremony, e.g. Maybe · Sangeet lists only households unsure about Sangeet. All still shows every household.
- Copy check-in list and Nudge next use the scoped list, and the copied list's filter line names the segment.

## No-answer filter (v44)

- Segments added after guests replied have no answer from those households. Replies adds a **No answer** chip that lists them.
- With **Any segment** it shows households missing at least one segment; pick a segment (e.g. Mehendi) to see only those missing that one.
- Each reply row lists missing segments as “Mehendi: no answer”. Copy check-in list and Nudge next work on the filtered list, and the guest page’s attendance form fills the gap.

## New-segment replies (v45)

- When a returning guest looks up their reply by phone and the hosts have added a segment since, the invite flags it as **New**, leaves it unselected, and asks them to choose before continuing. It no longer silently defaults to Coming · Veg. First replies also start blank (v48).
- WhatsApp check-ins from Replies and the guest page name the missing segments (“We've added Mehendi. Please let us know if you can make it.”), and the copied check-in list notes “no answer for Mehendi” per household.

## Phone matching (v46)

- `98765 43210`, `098765 43210` and `+91 98765 43210` now count as the same household when guests update a reply, and when hosts add a household, edit a contact, or import a CSV. Numbers written with another country code keep it.
- WhatsApp links and Cloud sends add `91` to bare 10-digit Indian mobiles, so check-ins reach the right chat.
- Phones are stored as typed. Duplicates saved before v46 are not merged; Replies now lists them (v47).

## Duplicate households (v47)

- Replies flags households that share a phone number typed in different formats, e.g. `98765 43210` and `+91 98765 43210`.
- The banner suggests keeping the latest reply. Hosts with edit access can delete each extra from the banner. Plate counts stay inflated until those extras are gone.
- Matching rows also show a **Duplicate phone** badge.

## Explicit RSVP answers (v48)

- The public invite no longer pre-selects **Coming · Veg** for a first reply. Guests choose Coming, Maybe, or Can't make it for each segment, and Coming still needs a meal.
- Continue stays blocked until every segment has an answer. Returning guests keep their earlier answers, and newly added segments still start blank.

## People phone search (v49)

- People search matches a household phone however it was typed. Searching `98765 43210` finds `+91 98765 43210`, and the other way around.
- Name search is unchanged. Results still cap at 100 households.

## Duplicate readiness (v50)

- Day-of readiness adds **One reply per phone**. Extra households that share a number warn and open the Replies tab.
- Events with no duplicate phones keep the check green. Copy / WhatsApp readiness summary includes the same line.

## CSV unanswered segments (v51)

- Guest-list CSV import no longer fills missing segments as Maybe. A household that only has a Haldi row stays unanswered for the other segments.
- A ceremony row with a blank Attending cell is rejected. The guest page leaves unanswered segments blank, and saving keeps them unanswered until a host chooses.
- Replies still lists those gaps under **No answer**.

## Still later

Payments.
