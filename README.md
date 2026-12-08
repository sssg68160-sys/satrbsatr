# سطر بسطر — Line by Line

A production React + TypeScript application for **Arabic speakers learning English (Arabic → English only)**.
Learners listen to a line, read its Arabic meaning, type the English sentence letter-by-letter with instant
feedback, tap any word for its Arabic meaning / IPA / part of speech, save words, and review them with
spaced repetition. Method: comprehensible input (CEFR A1–B1) → pushed output with immediate feedback →
active recall (cloze) → spaced review.

## No paid service is required

Everything runs on free tiers and open-source software. **No paid plan, paid API, or subscription is
needed or activated.** Pronunciation practice uses the browser's built-in `speechSynthesis` for playback
plus honest self-assessment — it is **playback practice, NOT AI pronunciation scoring**, and the app says
so on the Pronunciation page. No fake scores are generated anywhere.

## Architecture

```
src/
  data/content.ts     Typed content: 3 stories + 3 dialogues (36 lines), each line =
                      English sentence + Arabic translation + word dictionary {en, ar, ipa, pos}
                      + Arabic "noticing" note; plus the minimal-pairs set.
  lib/
    calc.ts           WPM and accuracy calculations (unit-tested)
    srs.ts            Spaced-repetition scheduling, SM-2 inspired (unit-tested)
    cloze.ts          Cloze generation and checking (unit-tested)
    store.ts          Guest progress in localStorage (key: typeline_ar_v1), speech helper
    supabase.ts       Supabase client; reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
                      If unset, the app runs fully in guest/local mode and auth pages
                      show a clear "not configured" state — login is never faked.
    auth.tsx          Auth context: email/password, Google OAuth, reset, session persistence
    sync.ts           Migrates guest localStorage progress to Supabase after login (upserts)
  components/ui/      shadcn/ui-style accessible components built locally on zinc tokens
                      (button, card, badge, input, progress, separator, tabs, accordion)
  components/shared.tsx  Logo (custom SVG), layout/nav, Reveal (IntersectionObserver),
                      Tilt (pointer glow/tilt), Magnetic buttons, CSS-3D hero scene
  pages/              Landing, Dashboard, Stories, Typing, Vocabulary, Review,
                      Pronunciation, Quiz, Progress, Profile, Auth (login/register/reset)
supabase/
  migrations/001_init.sql   12 tables, FKs, indexes, updated_at triggers, profile-on-signup
                            trigger, RLS enabled on all tables, owner-only policies
                            (auth.uid() = user_id), public read for content tables
  migrations/002_content_sync.sql  Additive content sync (12 stories / 72 lines / 215 words)
  migrations/003_progress_meta.sql user_progress.completed + resume (jsonb) — REQUIRED for
                            per-story completion/resume sync
  migrations/004_sync_integrity.sql user_progress.completed_lines + quiz_stats + pron_state
                            (jsonb) and the xp_events audit table — REQUIRED for line-level
                            completion sync and the XP ledger; the app degrades gracefully
                            (core progress still syncs) until it is applied
  seed.sql                  Story/dialogue catalogue + pronunciation pairs (mirrors the app data)
wrangler.toml         Cloudflare Workers Static Assets, SPA fallback
```

Design: **WHITE LIVING CANVAS** — permanently white background, no dark mode and no
`prefers-color-scheme` switching, hairline zinc borders, IBM Plex Sans Arabic + Inter via Google Fonts,
floating translucent CSS-3D shapes, generous whitespace. Motion respects `prefers-reduced-motion`;
typing screens stay calm and animations never capture keyboard input.

### 3D decision (Three.js / React Three Fiber)

Three.js + R3F were **not** added. The floating 3D objects are implemented in pure CSS 3D
(`HeroScene` in `src/components/shared.tsx`): zero bundle cost, no GPU-heavy canvas on mobile,
and nothing that can break the build. If you later want a real WebGL scene, add
`three @react-three/fiber @react-three/drei` and lazy-load it behind `React.lazy` on the landing page only.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests (SRS, WPM/accuracy, cloze)
npm run build      # type-check + production build into dist/
```

Without any `.env`, the app works completely in guest mode.

## Supabase setup (free plan)

1. Create a free project at https://supabase.com.
2. SQL Editor → run the migrations **in order**: `supabase/migrations/001_init.sql`,
   `002_content_sync.sql`, `003_progress_meta.sql`, `004_sync_integrity.sql`, then
   `supabase/seed.sql`. All migrations are additive and idempotent; 003 and 004 add the
   user_progress columns the sync layer uses (the app still syncs core progress without
   them, but line-level completion, quiz stats and the XP ledger need 004).
3. Project Settings → API → copy the **Project URL** and **anon public key** into `.env`
   (copy `.env.example`). Never use or commit the `service_role` key.
4. Authentication → Providers → Email: enabled by default. For Google, see below.
5. Authentication → URL Configuration: add your site URL and `http://localhost:5173` to Redirect URLs.

### Free-plan limits (verify current terms in the Supabase dashboard)

- Free projects include a limited database size, auth users, and bandwidth — ample for this app's scale.
- **Inactive free projects are paused after about a week of inactivity.** A paused project stops
  responding until restarted: open the Supabase dashboard → your project → **Restore project**
  (or "Resume"), wait for it to come back online, and the app reconnects automatically.
  While paused, the app still works in guest/local mode.
- The anon key is safe to expose in the frontend **only because RLS is enabled** on every table.

## Google OAuth setup

1. Google Cloud Console → create a project → APIs & Services → OAuth consent screen (External,
   app name + support email — free, no verification needed for testing users).
2. Credentials → Create OAuth client ID (Web application).
   Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. Supabase Dashboard → Authentication → Providers → Google: paste the Client ID and Client Secret.
   **The secret lives only in the Supabase dashboard — never in this repo or the frontend.**
4. In the app, "Continue with Google" calls `supabase.auth.signInWithOAuth({ provider: 'google' })`
   and returns to the site origin.

## Deploy to Cloudflare (free)

```bash
npm run deploy     # builds, then `wrangler deploy` (Workers Static Assets, ./dist, SPA fallback)
```

Or connect the repo in the Cloudflare dashboard (Workers & Pages → Create → connect GitHub):
build command `npm run build`, output `dist`. Set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` as build-time environment variables in the dashboard — they are public
anon values, not secrets. Use the free `*.workers.dev` subdomain; no custom domain is purchased.
Free Workers plans have daily request limits (see the Cloudflare dashboard for current numbers);
a static learning site of this size fits comfortably inside them.

## Testing

- `npm test` — Vitest unit tests for spaced-repetition scheduling, WPM/accuracy math, cloze checking.
- Manual QA checklist: guest typing flow end-to-end (listen → type → summary → cloze), saving a word,
  review due flow, minimal pairs playback, goal/streak updates, RTL/LTR rendering, mobile bottom nav,
  keyboard-only navigation, and (with Supabase configured) register → confirm email → login →
  guest-progress sync message on the Profile page → logout → protected routes redirect to login.

## Security notes

- RLS is enabled on all tables; private data policies are `auth.uid() = user_id` for every operation.
- No secrets in the repo: `.env` is git-ignored; only the public anon key reaches the browser.
- All user text is rendered through React (escaped by default); no `dangerouslySetInnerHTML` is used.

## Troubleshooting

- **Auth pages say "not configured"** → `.env` is missing or Vite wasn't restarted after editing it.
- **Login works but no cloud data** → check the project isn't paused (see above) and that
  `001_init.sql` ran without errors.
- **Google login loops** → the redirect URI in Google Cloud must exactly match the Supabase callback URL.
- **SPA route 404 on Cloudflare** → `wrangler.toml` must keep `not_found_handling = "single-page-application"`.
