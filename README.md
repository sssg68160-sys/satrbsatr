# سطر بسطر — Line by Line

A production React + TypeScript application for **Arabic speakers learning English (Arabic → English only)**.
Learners listen to a line, read its Arabic meaning, type the English sentence with instant feedback,
tap any word for its Arabic meaning / IPA / part of speech, save words, and review them with spaced
repetition. Method: comprehensible input (CEFR A1–B1) → pushed output with immediate feedback →
active recall → spaced review.

**Live site:** https://satrbsatr.pages.dev
**Repository:** https://github.com/sssg68160-sys/satrbsatr

## Content (verified against the source and the production database)

- **12 stories and dialogues, 72 lines** (CEFR **A1, A2, B1**), each line = English sentence +
  Arabic translation + per-word dictionary {en, ar, ipa, pos} + an Arabic "noticing" note.
- **215 vocabulary entries** and **12 pronunciation minimal pairs**.
- **Quizzes:** a deterministic generator builds 12 questions per story across **7 question types** —
  typed cloze, choice cloze, vocabulary recall, English translation choice, Arabic translation
  choice, word ordering, and listening — with explanations after checking and per-type accuracy stats.

## No paid service is required

Everything runs on free tiers and open-source software. **No paid plan, paid API, or subscription is
needed or activated.** Pronunciation practice uses the browser's built-in `speechSynthesis` for
playback plus honest listen-and-identify exercises — it is **playback practice, NOT AI pronunciation
scoring**, and the app says so on the Pronunciation page. No fake scores are generated anywhere.

## Architecture

```
src/
  data/content.ts     Typed content: 12 stories/dialogues (72 lines) as above, plus the
                      minimal-pairs set. Mirrored in Supabase by seed.sql + migration 002.
  lib/
    calc.ts           WPM and accuracy calculations (unit-tested)
    srs.ts            Spaced-repetition scheduling, SM-2 inspired (unit-tested)
    cloze.ts          Cloze generation and checking (unit-tested)
    quizgen.ts        Deterministic 7-type quiz generator (unit-tested)
    achievements.ts   12 achievements derived from verifiable progress records only
    store.ts          Progress store in localStorage (key: typeline_ar_v1 — kept from the
                      first release so existing learners keep their progress). Every XP
                      award flows through withXp()/recordLine() and appends an auditable
                      XP event; line completion is persistent and idempotent
                      (markLineComplete) — a story completes, and its +25 bonus pays,
                      only when every line is recorded, exactly once.
    supabase.ts       Supabase client; reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
                      If unset, the app runs fully in guest/local mode and auth pages
                      show a clear "not configured" state — login is never faked.
    auth.tsx          Auth context: email/password, Google sign-in, password reset
                      (/reset-password → /update-password), session persistence
    google.ts         Direct Google ID-token flow (see "Google sign-in" below)
    sync.ts           Two-way sync: pull → per-type merge → push, outbox flushes
                      (reviews, XP events, typing attempts), learning sessions
    syncEngine.ts     Background engine: pushes local changes every 15 s; guarded
                      pull-merge refresh on focus / visibility / reconnect
  components/ui/      shadcn/ui-style accessible components built locally
  components/shared.tsx  Logo (custom SVG), layout/nav (incl. mobile bottom bar +
                      «المزيد» More sheet), sync status pill, Reveal, Tilt, Magnetic
                      buttons, CSS-3D hero scene
  pages/              Landing, Dashboard, Stories, Typing, Vocabulary, Review,
                      Pronunciation, Quiz, Progress, Profile, Auth (login/register/
                      reset/update-password), Privacy
supabase/
  migrations/001_init.sql   Tables, FKs, indexes, updated_at triggers, profile-on-signup
                            trigger, RLS enabled on all tables, owner-only policies
                            (auth.uid() = user_id), public read for content tables
  migrations/002_content_sync.sql  Additive content sync (12 stories / 72 lines / 215 words)
  migrations/003_progress_meta.sql user_progress.completed + resume (jsonb)
  migrations/004_sync_integrity.sql user_progress.completed_lines + quiz_stats + pron_state
                            (jsonb) and the xp_events audit table (id-keyed, idempotent)
  migrations/005_history_sync.sql   user_progress.history + quiz_state (jsonb) — cross-device
                            daily analytics + quiz award state (see "Synchronization")
  seed.sql                  Story/dialogue catalogue + pronunciation pairs (mirrors the app data)
wrangler.toml         Cloudflare configuration (the production deployment is Pages — see "Deploy")
```

Design: **WHITE LIVING CANVAS** — permanently white background, no dark mode and no
`prefers-color-scheme` switching, hairline zinc borders, IBM Plex Sans Arabic + Inter via Google Fonts,
floating translucent CSS-3D shapes, generous whitespace. Motion respects `prefers-reduced-motion`;
typing screens stay calm and animations never capture keyboard input.

### 3D decision (Three.js / React Three Fiber)

Three.js + R3F were **not** added. The floating 3D objects are implemented in pure CSS 3D
(`HeroScene` in `src/components/shared.tsx`): zero bundle cost, no GPU-heavy canvas on mobile,
and nothing that can break the build.

## Learning-progress architecture

- **Guests:** all progress lives in the browser's localStorage and works fully offline.
- **Signed-in learners:** progress syncs two ways with Supabase (below). Guest progress made
  before registering is merged into the account at first login — never wiped.
- **Persistence guarantees:** completed lines are recorded per line and survive refresh;
  story percentages are computed from the recorded lines; daily history records the day's
  exact counted lines and XP independently (lines are never derived from XP); streaks and
  daily goals follow the learner's **local** calendar day.

## Synchronization (actual behavior)

- **At login:** pull cloud state → merge into local → push the merged state back. If the
  pull fails, nothing is pushed (a fresh device can never overwrite richer cloud data).
- **During a session:** local changes are pushed automatically every 15 s. Failed typing
  attempts, vocabulary reviews, and XP events wait in local outboxes and flush on the next
  successful push; XP events upsert by client-generated id, so re-flushing can never
  double-count.
- **Refresh without re-login:** when the app regains focus, becomes visible, or reconnects
  (throttled to at most once a minute, and only when no local changes are waiting to push),
  the engine runs the same pull-merge-push, so work done on a second device appears without
  logging out. Mounted pages reload their progress via a `typeline:cloud-merged` event.
  This is **periodic/opportunistic sync, not real-time sync**: two devices editing at the
  same moment reconcile at the next refresh or login.
- **Conflict rules are per data type**, never one global rule: monotonic counters take the
  max; XP reconciles as the max of the stored counter and the xp_events audit sum (never a
  sum of the two); completions and completed lines union; resume positions take the per-story
  max; quiz stats keep the record with more attempts wholesale; award-day records keep the
  later day; saved words union with the more advanced SRS state winning; daily history unions
  by day with per-day maxima.
- **Status:** the Profile page always shows the full sync state; the header pill appears
  while syncing / offline / failed (it is hidden while idle by design).
- **Graceful degradation:** the sync layer probes for the optional jsonb columns added by
  migrations 003 → 004 → 005 and falls back column-set by column-set, so core progress
  syncs even on a database that has not run the later migrations yet.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests
npx tsc -b         # TypeScript validation
npm run build      # production build into dist/
```

Without any `.env`, the app works completely in guest mode.

## Supabase setup (free plan)

1. Create a free project at https://supabase.com.
2. SQL Editor → run the migrations **in order**: `001_init.sql`, `002_content_sync.sql`,
   `003_progress_meta.sql`, `004_sync_integrity.sql`, `005_history_sync.sql`, then `seed.sql`.
   All migrations are additive and idempotent. The production project has **001–005 all
   applied and verified**; 005 (`history` + `quiz_state` on `user_progress`) was applied on
   2026-12-09 and verified in the Table Editor (jsonb, NOT NULL, defaults `'[]'` / `'{}'`)
   and via REST (the columns answer 200; anonymous access is still rejected). Cross-device
   daily-history sync is therefore active in the database; it takes effect for learners
   once a build containing the 005-aware sync code is deployed.
3. Project Settings → API → copy the **Project URL** and the **publishable (anon) key** into
   `.env` (copy `.env.example`):

   ```
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your publishable key>
   ```

   Never use or commit the `service_role` key.
4. Authentication → Providers → Email: enabled by default. For Google, see below.
5. Authentication → URL Configuration: Site URL = your site origin; add `https://<your-site>/**`
   and `http://localhost:5173` to Redirect URLs.

### Free-plan limits (verify current terms in the Supabase dashboard)

- Free projects include a limited database size, auth users, and bandwidth — ample for this app's scale.
- **Inactive free projects are paused after about a week of inactivity.** A paused project stops
  responding until restarted: open the Supabase dashboard → your project → **Restore project**,
  wait for it to come back online, and the app reconnects automatically. While paused, the app
  still works in guest/local mode.
- The anon/publishable key is safe to expose in the frontend **only because RLS is enabled** on every table.

## Google sign-in

The app uses a **direct ID-token flow** so Google's screens show the site's own domain
(`satrbsatr.pages.dev`), not the Supabase project domain:

1. `src/lib/google.ts` redirects the browser to Google with `response_type=id_token` and
   `redirect_uri=https://satrbsatr.pages.dev/login`. Google must receive the **SHA-256 hash**
   of the nonce; the returned ID token is then exchanged via Supabase `signInWithIdToken`,
   which must receive the **raw** nonce. (Sending the raw nonce to both fails with
   "Nonces mismatch".)
2. Google Cloud Console → OAuth consent screen (External; app name "Line by Line"; published —
   unverified apps are capped at 100 users). Credentials → OAuth client (Web application):
   Authorized JavaScript origin `https://satrbsatr.pages.dev`; Authorized redirect URIs:
   `https://satrbsatr.pages.dev/login` (used by the direct flow) and
   `https://<your-project-ref>.supabase.co/auth/v1/callback` (kept as a rollback path).
3. Supabase Dashboard → Authentication → Providers → Google: paste the Client ID and Client
   Secret. **The secret lives only in the Supabase dashboard — never in this repo or the frontend.**

## Deploy to Cloudflare (free)

Production is a **Cloudflare Pages** project (`satrbsatr`) serving https://satrbsatr.pages.dev,
deployed by direct upload of the production build:

```bash
npm run build      # outputs dist/
# upload dist/ to the Pages project (dashboard drag-and-drop, `wrangler pages deploy dist`,
# or the Pages upload API)
```

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are build-time values baked into the bundle —
they are public anon values, not secrets. No custom domain is purchased; the free
`*.pages.dev` subdomain is the canonical address. (An earlier Workers deployment was abandoned:
it served a blank page; Pages is canonical.)

## Testing

- `npm test` — Vitest unit tests (39): SRS scheduling, WPM/accuracy math, cloze checking,
  the 7-type quiz generator (all seven types exercised across the corpus), content
  integrity (12 stories / 72 lines / 215 words / 12 pairs), persistent line completion
  and idempotency, per-type sync merge rules (including cross-device daily history),
  XP-integrity rules, and derived achievements.
- `npx tsc -b` — strict TypeScript validation.
- Manual QA checklist: guest typing flow end-to-end (listen → type → summary → quiz), saving
  a word, review-due flow, minimal-pairs playback, goal/streak updates, RTL/LTR rendering,
  mobile bottom navigation, keyboard-only navigation, and (with Supabase configured)
  register → confirm email → login → guest-progress merge → refresh persistence →
  second-device login → focus-refresh pull → logout.

## Security notes

- RLS is enabled on all tables; private-data policies are `auth.uid() = user_id` for every operation.
- No secrets in the repo: `.env` is git-ignored; only the public publishable key reaches the browser.
- All user text is rendered through React (escaped by default); no `dangerouslySetInnerHTML` is used.

## Troubleshooting

- **Auth pages say "not configured"** → `.env` is missing or Vite wasn't restarted after editing it.
- **Login works but no cloud data** → check the project isn't paused (see above) and that
  `001_init.sql` ran without errors.
- **Google login fails with "Nonces mismatch"** → the nonce contract in "Google sign-in" above:
  hash to Google, raw nonce to Supabase.
- **Daily charts start fresh on a new device** → the deployed build predates the
  005-aware sync code. Migration `005_history_sync.sql` itself is applied on the
  production project (2026-12-09); deploy a current build to activate the sync.
