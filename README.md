# GatherCount

A wedding RSVP and catering-count platform for hosts in India — built so families stop guessing guest numbers and food preferences, and stop over-ordering for the caterer.

**Live app:** [gathercount.vercel.app](https://gathercount.vercel.app)  
**Code:** [`event-rsvp/`](./event-rsvp) (Next.js + Postgres)

---

## The problem

Planning a wedding (or any large family event) still looks like this for many households:

1. **Invites go out by hand or WhatsApp**, often as a card or a photo — with no structured way for guests to reply.
2. **Hosts do not know who is actually coming**, for which ceremony (Haldi, Mehendi, Sangeet, Wedding, Reception), or with how many people.
3. **Food preference is a guess.** Some households are mostly veg, some non-veg, some Jain; kids and allergies rarely get captured cleanly.
4. **Caterers get a padded headcount.** Families quote a “safe” large number, then leftover food and wasted spend show up after the event.
5. **Vendor discovery is a separate mess.** Even when headcount is clearer, finding a photographer, decorator, or caterer that fits city and budget is still scattered across Instagram and word of mouth.

Existing wedding sites and marketplaces focus on discovery, inspiration, or booking. Few close the loop that matters on the ground: **guest answers → reliable plate counts → something a caterer (and later a vendor shortlist) can use.**

---

## The solution we are proposing

**GatherCount** is a free host workspace that starts with the guest loop, then grows into curated vendors and matching.

### What hosts get today

| Need | How GatherCount helps |
|------|------------------------|
| Event types | Wedding, birthday, or corporate templates with the right segments |
| Easy guest reply | Share one public invite link (`/i/…`) — guests never create an account |
| Household answers | Who is coming, party size, per-ceremony attendance, veg / non-veg / Jain / kids |
| Catering sheet | Live plate counts + configurable buffer (default 7%) + CSV export |
| Stay in WhatsApp | Copy a reply summary; optional email digest |
| People view | Search households across events |
| Assistant | Chat grounded on *this host’s* RSVP and event data (not invented guests) |
| Vendors (v2) | Hand-curated Delhi directory filterable by category and budget |
| Account safety | Host username + password login + optional authenticator 2FA |

### What we are *not* trying to be (yet)

- Not a full wedding marketplace with payments and vendor self-serve signup
- Not a WhatsApp Business API bot (v1 uses share links and `wa.me` copy)
- Not seating charts, gifts, or registry

Those can come later. The product wedge is **accurate guest intent → usable counts**, then **curated vendors**, then **matching counts to vendors**.

---

## How it works (simple flow)

```text
Host creates wedding + ceremonies
        ↓
Host shares invite link on WhatsApp
        ↓
Guests RSVP on their phone (household + food prefs)
        ↓
Host sees live catering sheet / CSV / digests
        ↓
Host browses curated vendors (and later: match by counts & budget)
```

---

## Roadmap (product sequence)

1. **v1 — Guest loop** — invites, RSVPs, catering sheet *(shipped)*
2. **v1.1 — Polish** — edit reply by phone, People, digests, Assistant, settings/2FA *(shipped)*
3. **v2 — Vendors** — curated city directory *(shipped for Delhi)*
4. **v3 — Match** — shortlist vendors using live plate counts and budget *(shipped)*
5. **v4 — Event types** — birthday / corporate on the same shell *(shipped)*
6. **v5 — Ops** — WhatsApp digests, multi-host roles *(shipped)*
7. **v6 — Timeline** — ceremony run-of-day with times, notes, and live headcounts *(shipped)*
8. **v7 — Agenda shape** — add / remove / reorder ceremonies & segments *(shipped)*
9. **v8 — Vendor roster** — pin matched vendors to events and agenda segments *(shipped)*
10. **v9 — Coordinator brief** — day-of share pack with vendor notes and team contacts *(shipped)*
11. **v10 — Day-of readiness** — checklist from live event data before run day *(shipped)*
12. **v11 — Archive events** — finish-and-file host lifecycle without deleting data *(shipped)*
13. **v12 — WhatsApp Cloud setup** — Settings integrations status, checklist, and test ping *(shipped)*
14. **v13 — Account deletion** — self-serve host account wipe with confirmations *(shipped)*
15. **v14 — Host transfer** — move primary event ownership to a co-host *(shipped)*
16. **v15 — Synced preferences** — notification prefs and digest phone on the account *(shipped)*
17. **v16 — Security alerts** — email on 2FA changes and host transfer *(shipped)*
18. **v17 — Dashboard search** — filter events by title, city, or names *(shipped)*
19. **v18 — Account theme** — Appearance theme synced to the account across devices *(shipped)*
20. **v19 — Edit event details** — title, names, city, and date on Overview after create *(shipped)*
21. **v20 — Guest-list CSV** — download household replies from the Replies tab *(shipped)*
22. **v21 — Guest WhatsApp nudge** — prefilled check-in from Replies / People when phone is set *(shipped)*
23. **v22 — Guest calendar** — download .ics for attending segments after RSVP *(shipped)*
24. **v23 — Host calendar** — download .ics for timed ceremonies from share / Invite *(shipped)*
25. **v24 — Allergy rollup** — catering sheet lists guest allergy notes with copy / WhatsApp / CSV *(shipped)*
26. **v25 — Maybe chase** — Replies attendance filter plus bulk check-in list / sequential WhatsApp nudge *(shipped)*
27. **v26 — Delete guest reply** — editors remove test/wrong household RSVPs from Replies or People *(shipped)*
28. **v27 — Edit guest contact** — editors update household name, phone, party size, and notes on People *(shipped)*
29. **v28 — Edit guest attendance** — editors fix yes/maybe/no, meals, and allergy notes on People *(shipped)*
30. **v29 — Add household reply** — editors record offline RSVPs from Replies without the public invite *(shipped)*
31. **v30 — Guest-list CSV import** — editors upload the guest-list export to create or update households *(shipped)*
32. **v31 — Replies search** — filter households on Replies by name or phone, with attendance chips *(shipped)*
33. **v32 — Other plates** — catering sheet, copy/WhatsApp, and vendor match show Other / Unspecified meals *(shipped)*
34. **v33 — Multi-day events** — optional end date on create/edit with range display *(shipped)*
35. **v34 — Draft events** — save as draft, publish / move to draft, guest link tied to status *(shipped)*
36. **v35 — Reply-by deadline** — optional date after which guest replies close automatically *(shipped)*
37. **v36 — Duplicate event** — copy an event's segments and invite into a fresh draft *(shipped)*
38. **v37 — Household limit** — optional cap on people per guest reply, enforced on the invite *(shipped)*
39. **v38 — Venue capacity** — per-segment seat capacity with near-full / over-capacity warnings on the Timeline *(shipped)*
40. **v39 — Reply-by reminders** — countdown on Overview/Replies; check-in nudges include the deadline while it is open *(shipped)*
41. **v40 — Catering capacity** — venue seats vs plate counts on the catering sheet, copy, CSV, and assistant *(shipped)*
42. **v41 — Capacity readiness** — day-of checklist warns when replies exceed venue seats *(shipped)*
43. **v42 — Dashboard reply status** — event cards show reply counts and reply-by countdown *(shipped)*
44. **v43 — Replies segment filter** — scope Yes / Maybe / No to one segment and nudge just those households *(shipped)*
45. **v44 — No-answer filter** — find households with no reply for a segment added later, and nudge them *(shipped)*
46. **v45 — New-segment replies** — returning guests must answer newly added segments, and nudges name them *(shipped)*
47. **v46 — Phone matching** — one household per number however it is typed, and WhatsApp links include the country code *(shipped)*
48. **v47 — Duplicate households** — Replies flags extras that share a phone so hosts can delete them and stop double-counting plates *(shipped)*
49. **v48 — Explicit RSVP answers** — first replies start blank so guests must choose attendance and a meal, instead of defaulting to Coming · Veg *(shipped)*
50. **v49 — People phone search** — find a household by phone even when the number was typed in a different format *(shipped)*
51. **v50 — Duplicate readiness** — day-of checklist warns when extra replies share a phone and opens Replies *(shipped)*
52. **v51 — CSV unanswered segments** — import leaves missing segments unanswered instead of defaulting them to Maybe *(shipped)*

---

## Repository layout

| Path | Purpose |
|------|---------|
| [`event-rsvp/`](./event-rsvp) | Production Next.js app, Prisma schema, deploy config |
| [`event-rsvp/README.md`](./event-rsvp/README.md) | Local setup, env vars, scripts, routes |

---

## Who it is for

- **Hosts** (families planning a wedding) — signed-in workspace  
- **Guests** — public invite link only; no login  

GatherCount is free for hosts in the current phases.
