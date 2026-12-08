# FINAL REPORT — Post-Update Audit & Critical Fixes (CORRECTED)

**Site:** «سطر بسطر — Line by Line» — https://satrbsatr.pages.dev
**Date:** 2026-12-09 (Asia/Damascus)
**Status of this document:** This is the corrected final report. It replaces the
earlier `AUDIT-REPORT-2026-12-09.md`, which was a pre-deployment snapshot
(written ~01:29 +03, before the migration run, deployment, and live checks)
that was packaged into an evaluation ZIP without being updated — an error by
the assistant, clarified to the owner with read-only platform evidence.

---

## 1. Version identifiers — read carefully, they are four different things

| Identifier | Value | What it is |
|---|---|---|
| GitHub commit | `c8bf6f13a5ab4f68e1111b91d3f7294df32020f4` | Current head of `main` in `sssg68160-sys/typeline-arabic` (2026-12-08T22:38:46Z). Contains the 18 audit-fix paths, content-identical to local commit `8bbcc0c` for those paths. |
| Deployed build source | `8bbcc0c` (local git) | The exact source the live production build was compiled from. |
| Local-only commit | `b2c40ad` (local git) | One commit ahead of the deployed source. Touches ONE file (`src/pages/Typing.tsx`), 2 lines: the story-completion quiz button label «اختبار الفراغات» → «اختبار القصة» and one matching sentence. Copy only, no logic. NOT deployed, NOT on GitHub. It IS included in this ZIP, because the ZIP is archived from exact current local source (HEAD `b2c40ad`). |
| Cloudflare deployment ID | `666b930f-a67d-4dc1-bd0d-ae5f63002e72` | A Pages deployment ID — **not** a git commit. Created 2026-12-08T22:37:05Z, environment `production`, latest stage `success`, URL https://666b930f.satrbsatr.pages.dev. It is the newest production deployment. Pages direct-upload deployments carry no git metadata; equivalence with `8bbcc0c` is proven by content hashes (Section 2). |

**ZIP provenance:** this ZIP is `git archive` of local HEAD `b2c40ad`
(82 source files) plus this report (83 files total). No `.env`, no
`node_modules`. Therefore the ZIP = deployed source (`8bbcc0c`) + the one
local-only copy commit (`b2c40ad`) + this report. Nothing else differs.

## 2. Deployment manifest (from Cloudflare's own deployment record)

| Path | SHA-256 (first 32 hex) |
|---|---|
| `/assets/index-CgGGhZpf.js` | `dbb40487b60a0cbcb476b66e1fd82545` |
| `/assets/index-DPzUajR6.css` | `c7ba39779a5db9f2544b587d1a1f0507` |
| `/index.html` | `c46ce2717824b4c2d0faa38275cf40e7` |
| `/favicon.svg` | `b087729e7382c50fc50e2bcdafa4d4e3` |

Independent re-check after deployment: the live JS bundle fetched from
https://satrbsatr.pages.dev hashes to `dbb40487…` (exact match with the local
build of `8bbcc0c`); `/`, `/login`, `/privacy`, JS (549,606 B) and CSS
(35,040 B) all returned HTTP 200 with exact byte sizes.

## 3. Migration 004 — execution and verification

- **File:** `supabase/migrations/004_sync_integrity.sql` (additive, idempotent:
  `completed_lines` / `quiz_stats` / `pron_state` jsonb columns on
  `user_progress`, plus the `xp_events` table with owner-only RLS).
- **Execution:** run verbatim in the owner's signed-in Chrome, Supabase SQL
  Editor, production project `wfmwlbblbpmarxzuxflw`, 2026-12-09 01:30–01:34
  +03. Result, verbatim: **"Success. No rows returned."**
- **Independent verification (REST, public key):**
  - Before the migration (independent DB audit): `GET /rest/v1/xp_events` →
    **404** (table missing).
  - After the migration (probed twice, including during the discrepancy
    clarification): `GET /rest/v1/xp_events` → **HTTP 200**;
    `GET /rest/v1/user_progress?select=completed_lines,quiz_stats,pron_state`
    → **HTTP 200**. PostgREST returns 404 for a missing table and 400 for a
    missing column, so the table and all three columns exist in production.
- The same DB audit confirmed RLS soundness: every user-owned table returns
  0 rows to an unauthenticated request, and public content counts are exact
  (stories 12, story_lines 72, vocabulary 215, pronunciation_exercises 12).

## 4. Audit outcome by area (brief → verdict)

**Confirmed real → fixed:**
- *Line-level persistence* — completed lines lived in React state only;
  refresh wiped them and line XP + the +25 story bonus could be re-earned.
  Now a persistent `completedLines` record with idempotent marking; the story
  completes (and the bonus pays) only when every line is recorded, once.
- *Analytics* — Dashboard/Progress derived completed lines from `XP / 10`
  (with UTC day keys). Now exact per-local-day recorded line counts; legacy
  days render without invented numbers.
- *XP integrity* — pronunciation +2/round was farmable by remounting a
  session; now capped once per pair per day. All XP flows through an
  auditable `xp_events` ledger (id-keyed idempotent upserts). Achievements
  are derived from verifiable records (12 definitions) instead of never
  being written.
- *Quiz variety* — was fill-in-the-blank only. A deterministic generator
  (`src/lib/quizgen.ts`) now builds 12 questions per story across 7 types
  from existing content, with explanations after checking and per-type
  accuracy stats.
- *Mobile navigation* — the bottom bar omitted dashboard/pronunciation/
  profile; now 4 primary items + a «المزيد» (More) sheet exposing all
  sections. **Implemented in code; NOT independently verified at ~375px —
  see Section 6.**

**Already correct → verified, not duplicated:** two-way pull-merge-push sync
with guest-progress migration and a reviews outbox; RLS policies; the
`daily_goals` upsert conflict target. Gaps closed this round: an auto-sync
engine (15 s push cycle, online/offline aware, backoff retry, visible state
in Profile; the header pill is state-driven and hidden while idle), a local
outbox for failed typing-attempt logs, `learning_sessions` wired into the
typing lifecycle, per-data-type merge rules (union for completions,
wholesale record for quiz stats, later-day for pronunciation state).

## 5. Tests actually executed

- TypeScript (`tsc -b`): clean.
- Unit tests: **31/31 pass** (7 pre-existing + 9 quiz-generator + 15 audit
  tests covering persistence idempotency, merge rules, analytics
  independence from XP, XP duplicate prevention).
- Production build: succeeds (pre-existing >500 kB chunk warning only).
- **Live browser checks** (owner's Chrome, 2026-12-09 01:37–01:40 +03,
  signed in as the owner):
  1. Google sign-in regression — **PASS**.
  2. Header sync indicator — **NOT OBSERVED** (pill hidden while status is
     "idle" by design; Profile always shows the full sync-state text).
  3. Line persistence — **PASS** (completed line 2 of The Lost Key; full
     reload resumed at line 3; stories list 17% → 33%; «سطر مكتمل» shown).
  4. Quiz variety — **PASS** (all 7 types observed; feedback with correct
     answer, word entry, and grammar note after «صحّح إجاباتي»).
  5. Dashboard & Progress — **PASS** (real recorded counts; derived
     achievements section with «أول سطر متقن» marked achieved).
  6. Mobile navigation at ~375px — **NOT VERIFIED** (Section 6).

## 6. Mobile navigation — remains UNVERIFIED (read before claiming otherwise)

The code fix is deployed (bottom bar with 4 primary items + «المزيد» sheet),
but no agent-driven check at ~375px has succeeded in this environment:
- The device browser (owner's Chrome) exposes no viewport-resize or
  DevTools-emulation control to the agent (viewport stayed 1366×633).
- In the cloud browser, DevTools shortcuts, zoom, and edge-dragging had no
  effect; the owner personally took over **twice**, resized to ~375px, and
  reported seeing the mobile layout with a bottom bar — but each time
  control returned to the agent, the viewport had snapped back to
  1920×1000, so the agent could not independently observe or test it.
- **Conclusion:** mobile navigation at ~375px is implemented and deployed
  but **not independently verified**. The owner's own observation during
  takeover (bottom bar visible) is noted as a user observation, not as an
  agent test result.

## 7. Remaining limitations (explicit)

1. **Daily analytics charts on a new device:** per-day activity history
   (`history`) and quiz-award state are stored locally only. On a new
   device, a learner's totals, XP, story completions, and positions are
   restored from the cloud, but the daily/weekly charts start fresh from
   that device's first day — past days' per-day breakdowns are not
   reconstructed. Totals are correct; historical daily granularity is not
   portable across devices.
2. Mid-session auto-sync is push-only; simultaneous editing on two devices
   reconciles at the next login pull-merge, not continuously.
3. Guest typing attempts reach the cloud only if the learner signs in on
   that same device.
4. Header sync pill is hidden while the sync status is "idle" (Profile
   shows the full state text at all times).
5. The quiz entry point appears on the story-completion screen by design.
6. README's Google OAuth section still describes the older
   `signInWithOAuth` flow (documentation only; the live flow is the direct
   id_token flow and was regression-tested, check 1 above).
7. Mobile ~375px layout: unverified, per Section 6.

## 8. Manual steps required from the owner

None for this update. Migration 004 is applied; the deployment is live;
GitHub is current except the one local-only copy commit (`b2c40ad`), which
will ride the next deployment whenever one occurs.
