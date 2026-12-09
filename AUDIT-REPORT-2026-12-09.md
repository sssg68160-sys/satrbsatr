# FINAL AUDIT REPORT — Quality Audit, Fixes & GitHub Release

**Site:** «سطر بسطر — Line by Line» — https://satrbsatr.pages.dev
**Repository:** https://github.com/sssg68160-sys/satrbsatr
**Date:** 2026-12-09 (Asia/Damascus)
**Status of this document:** Final report for the quality-audit & release phase. It
supersedes all earlier audit reports, including the pre-deployment snapshot that was
packaged into an earlier evaluation ZIP by mistake (clarified to the owner with
read-only GitHub/Cloudflare/Supabase evidence at the time).

---

## 1. Identifiers — four different things, kept separate

| Identifier | Value | What it is |
|---|---|---|
| Final source commit (GitHub `main`) | `30b9da2403e1263fe09b685ee3d69b7845a1e86c` | The commit this report describes: sync refresh + cross-device analytics + migration 005 + README rewrite + tests, verified by reading the files back from GitHub. This report itself is added in a documentation-only commit directly on top of it. |
| Previous GitHub commit | `27c9136d03c81f78e0233c4cc905b633d6b5f845` | Initial full snapshot of this repository (project source at local `b2c40ad` + the previous corrected report). |
| Cloudflare deployment ID | `666b930f-a67d-4dc1-bd0d-ae5f63002e72` | A Pages deployment ID — **not** a git commit. Production still runs this deployment, built from source `8bbcc0c`. **The changes in commit `30b9da24` are NOT deployed** (see Section 10). |
| Earlier repository | `sssg68160-sys/typeline-arabic` (commits up to `c8bf6f13…`) | The original private repository, superseded by `satrbsatr` at the owner's instruction (the site's own name). Historical references to it describe where earlier work lives, nothing more. |

## 2. Files changed in this phase

| File | Change |
|---|---|
| `src/lib/syncEngine.ts` | Guarded pull-merge refresh on focus / visibility / reconnect (Section 4). |
| `src/lib/sync.ts` | Pull ladder + push fallback extended for migration 005; history & quiz-state merge rules; comments corrected. |
| `src/lib/store.ts` | `useProgress` reloads on the `typeline:cloud-merged` event so mounted pages show refreshed cloud state. |
| `src/lib/audit.test.ts` | +3 tests (history merge ×2, quiz-state merge). Suite is now 34 tests. |
| `supabase/migrations/005_history_sync.sql` | NEW — additive, idempotent (Section 7). |
| `README.md` | Fully rewritten to describe the current application. |
| `AUDIT-REPORT-2026-12-09.md` | Replaced by this report. |

## 3. Issues found and corrected

1. **Mid-session sync was push-only** — changes from a second device only arrived after
   logout/login. **Fixed** (Section 4).
2. **Daily analytics were not portable** — per-day history existed only in localStorage, so
   charts started fresh on a new device. **Fixed in code + migration 005** (Section 5);
   activation requires the owner to run migration 005 (Section 11).
3. **Quiz XP award state was local-only** — a story's daily quiz XP could be re-earned on a
   second device. Now syncs via migration 005 (`quiz_state`, later-day-wins merge).
4. **README was stale** — it described 3 stories/36 lines, the old `signInWithOAuth` Google
   flow, and a Workers deployment. Rewritten: 12 stories / 72 lines / 215 words / 12 pairs,
   A1–B1, the 7 quiz types, the actual sync behavior, migrations 001–005, the direct
   ID-token Google flow with its nonce contract, and Pages deployment.
5. **Documentation referenced the old repository** (`typeline-arabic`) — corrected to
   `satrbsatr` throughout the current documentation; historical mentions are labelled as such.

**Verified already-correct (not re-fixed):** persistent idempotent line completion; XP
ledger with id-keyed idempotent upserts; per-type merge rules for completions / quiz stats /
pronunciation state / saved words; pull-failure blocks push; RLS on all tables (independent
REST audit: user-owned tables return 0 rows unauthenticated; public content counts exact —
12 / 72 / 215 / 12); `daily_goals` upsert conflict target `(user_id, day)`.

## 4. Synchronization behavior (as now implemented)

- **Login:** pull → per-type merge → push. A failed pull blocks the push.
- **During a session:** local changes push automatically every 15 s; outboxes (typing
  attempts, vocabulary reviews, XP events) flush on push and survive failures.
- **Refresh without re-login (new):** on window focus, on becoming visible, and on
  reconnect — throttled to at most once per 60 s — the engine runs the full pull-merge-push,
  **but only when the local store has no unsynced changes** (its hash equals the last synced
  hash). That guard is what makes a mid-session pull safe with this store design: nothing
  local can be overwritten, the merge is monotonic per data type, and mounted pages reload
  via the `typeline:cloud-merged` event. When local changes are pending, pushing them takes
  priority and the refresh waits for a later trigger.
- **Honest classification:** this is periodic/opportunistic synchronization, **not**
  real-time sync. Two devices editing in the same minute reconcile at the next refresh
  or login. No data type can be overwritten by an older record: counters take maxima,
  completions union, award days take the later day, quiz stats keep the higher-attempt
  record wholesale, XP reconciles by max (counter vs. audit sum — never summed).

## 5. Cross-device daily analytics — status

- **Cause (confirmed in code):** `history` (per-day XP + exact counted lines) and
  `quizAwarded` had no cloud columns; the merge explicitly kept them local.
- **Fix:** migration 005 adds `history` and `quiz_state` jsonb columns to `user_progress`.
  Pull/push handle them with the same graceful column-fallback ladder as 003/004, so the
  app works identically before and after 005 runs. Merge = union of days with per-day
  maxima (no double-counting, nothing reconstructed). Local history recorded before 005
  is uploaded on the first sync after 005 runs, so charts become portable from real
  recorded data only.
- **Honest limit:** activity that was never recorded anywhere (e.g., guest-only days on a
  device that never signed in) cannot and will not be reconstructed. Days are recorded in
  the learner's local timezone (`localDay`), consistently on every device.

## 6. Mobile verification — VERIFIED at 375px and 390px

Method: direct window resize / DevTools emulation is unavailable in the agent browsers
(the viewport cannot be held below desktop width — three earlier attempts failed). This
phase used a web-based responsive tester (Mobile Viewer — Responsive Viewport Resizer)
that embeds the live site in a device-width iframe; CSS media queries respond to the
iframe width, and the tool's live badge confirmed the exact sizes: **375 × 667** and
**390 × 844**. The verified build is the production deployment `666b930f` — the mobile
navigation code is unchanged by this phase's commits.

Results (both widths, logged-out state):
- **Bottom bar: 5 items** — الرئيسية، القصص، كلماتي، مراجعة، المزيد.
- **«المزيد» opens a «كل الأقسام» sheet** with إغلاق القائمة and links: لوحتي، النطق،
  تقدمي، حسابي، سياسة الخصوصية، تسجيل الدخول. Tapping «المزيد» again closes it.
- **Every major section is reachable** (4 direct + the rest via the sheet); tapping
  القصص at 390px navigated to /stories (12 stories listed).
- **No horizontal overflow observed** on /, /stories, /practice/lost-key (visual/DOM
  observation, not a programmatic scrollWidth measurement).
- **Header:** desktop links hidden; logo + دخول only; remains visible while scrolling
  (sticky).
- Caveats: the preview was logged out, so the signed-in header state was not re-checked
  at mobile width; one sheet-link tap was blocked by the test tool's own scrolling,
  not by the site (the link's presence in the sheet was confirmed).

## 7. Database migration status

| Migration | Status |
|---|---|
| 001–004 | **Applied to production** and verified (004 verified via REST: `xp_events` 404 → 200 after the run; run result "Success. No rows returned"). |
| 005 `history` + `quiz_state` | **APPLIED to production 2026-12-09 03:16–03:18 +03 and verified** — see the Correction at the end of this report. (At the time the main text was written it was prepared-but-unapplied; that status is superseded.) |

No destructive SQL exists in any migration. No `.env`, service-role key, password, or
token appears anywhere in this repository (verified in the release manifest).

## 8. Tests executed — actual results

- `npx tsc -b` — **clean** (strict TypeScript).
- `npx vitest run` — **34/34 pass** (3 files): SRS, calc, cloze, quiz generator (7 types),
  line-completion persistence/idempotency, XP integrity, per-type merge rules including
  the new history/quiz-state merges, derived achievements.
- `npm run build` — **succeeds** (pre-existing >500 kB chunk warning only).
- Educational regression (code-level, against the test suite + prior live checks):
  story completion persists across refresh (live-verified 2026-12-09 01:37–01:40 +03);
  dictation does not reveal answers early and recall requires ≥85% (honest-mode rules,
  unit-covered); vocabulary review requires a genuine recall attempt before grading
  (SRS gating); XP cannot be re-farmed (idempotent marks, per-day caps, ledger);
  achievements derive only from verifiable records; daily goals use recorded activity.
- **Not executed:** a live end-to-end run of the NEW sync code (it is not deployed —
  Section 10); component/E2E tests do not exist in this project (unit tests only).

## 9. Feature classification

| Feature | Classification |
|---|---|
| Learning modes, quizzes (7 types), SRS review, achievements | Implemented and tested |
| Two-way sync at login; 15 s session push; outboxes; XP ledger | Implemented and tested (live, previous phase) |
| Focus/visibility/reconnect pull-merge refresh | Implemented; unit-level merge tests pass; **not fully tested** (not deployed yet) |
| Cross-device daily history + quiz state (005) | Implemented; **requires owner action** (run migration 005) and deployment to take effect |
| Mobile navigation at 375/390px | Implemented and tested (Section 6, with stated caveats) |
| Real-time (instant) multi-device sync | **Not implemented** (periodic/opportunistic by design) |

## 10. Deployment status

**No new deployment was made in this phase** (per the task's deployment policy).
Production continues to run deployment `666b930f` (source `8bbcc0c`) at
https://satrbsatr.pages.dev, unchanged and working. The final source (commit
`30b9da24`) is on GitHub `main` and in the release ZIP. Deploying it is a safe,
reversible step (same Pages upload procedure as previous deployments) whenever the
owner asks.

## 11. Manual steps for the owner

1. ~~**Run migration 005**~~ — **DONE 2026-12-09** (see the Correction at the end
   of this report): applied verbatim in the SQL Editor, "Success. No rows
   returned", and independently verified. No further database action is pending.
2. **(Optional) Redeploy** — ask for a redeploy of commit `30b9da24` to
   satrbsatr.pages.dev to put the sync improvements live; until then the live site
   behaves exactly as before.

## 12. Remaining limitations

1. Sync is periodic/opportunistic, not real-time (Section 4).
2. Until migration 005 runs AND the new build is deployed, daily charts still start
   fresh on a new device (totals/completions restore as before).
3. Mid-session refresh is skipped while unsynced local changes exist (by design, for
   safety); those changes push first and the refresh follows on a later trigger.
4. Guest activity reaches the cloud only if the learner signs in on the same device.
5. The header sync pill is hidden while idle by design; Profile shows the full state.
6. Mobile verification caveats in Section 6 (logged-out preview; overflow observed,
   not measured programmatically).
7. Unit tests only — no component or end-to-end test suite exists.

---

## Addendum — Final Update Mission (2026-12-09, second phase)

Executed against this repository's actual state (verified head `c624ca61` before
starting; previously verified work was re-checked, not redone).

**New source commit:** `1f441e9071fa964765940ca4b424d6ee0330e3c6` (on top of
`30b9da24`). This addendum is added in a documentation-only commit on top of it.

### Changes in this phase
- **Honest pending sync status** (`syncEngine.ts`, `store.ts`, `shared.tsx`,
  `Profile.tsx`): a new `pending` status («بانتظار المزامنة») is raised the moment
  local changes exist that have not been pushed yet — the store announces every
  write (`typeline:local-changed`), so the header pill never claims «متزامن»
  while changes are waiting. Profile shows the matching full text.
- **Route-level code splitting** (`App.tsx`): all pages except the landing page
  are `React.lazy` chunks. Main bundle: **549,606 B → 475,382 B**; the >500 kB
  chunk warning is gone; 19 JS chunks total, pages load on demand.
- **Tests 34 → 39**: new `content.test.ts` (content integrity) and full-corpus
  quiz coverage (below). `npx tsc -b` clean; `npx vitest run` **39/39**;
  `npm run build` succeeds.

### Educational content review (all 72 lines read)
Counts extracted from the source data, not from documents: **12 stories,
72 lines, 215 unique vocabulary words, 12 minimal pairs** — matching the
documentation. Every English line and Arabic translation was read: grammar is
sound and level-appropriate (A1 dialogues → B1 conditionals / past perfect /
passive), translations are accurate and natural, no misleading literal
translations and no content errors were found, so **no content was changed**.
New automated guards: content-integrity tests (counts, unique ids, valid
levels, non-empty fields, IPA format, note present on every line — the note is
the explanation source) and quiz tests proving **all 7 question types are
exercised across the corpus**, unique question ids, valid line references, and
the previously existing guarantees (unique options, exactly one correct answer,
word-order reconstruction and grading).

### XP & security review
- Code audit: the only place XP increases is inside `withXp()` (store.ts) —
  every award appends an id-keyed ledger event; flushes upsert with
  `ignoreDuplicates`, so retries after a network failure cannot double-award.
  Idempotent line marks and per-day caps (quiz per story, pronunciation per
  pair) are unit-tested.
- **Live production probes (2026-12-09, non-destructive):** anonymous read of
  `xp_events` / `user_progress` returned zero rows (RLS holds); an anonymous
  INSERT into `xp_events` was **rejected (HTTP 401)**; public `stories` count
  = 12 as designed; selecting the `history` column returned **HTTP 400**,
  confirming migration 005 is still **not applied** (owner action, unchanged).
- Honest limit (unchanged): XP is awarded client-side by architectural design;
  RLS confines any tampering to the tamperer's own account, and the ledger
  makes awards auditable. Server-side award validation would require a backend
  component and is documented as a proposal, not implemented.

### Responsive verification — additional widths (live site, iframe tester,
exact badge-confirmed sizes; the verified build is still deployment `666b930f`)
- **430 × 932:** mobile layout; home/login/stories/practice render fully in one
  column; no overflow observed. One unconfirmed observation inside the tester
  only: the fixed bottom bar appeared to overlap the login button when
  scrolled — the layout already gives main content bottom padding (`pb-24`),
  and the artifact did not reproduce outside the tester; recorded as
  unconfirmed, not as a defect.
- **768 × 1024:** mobile navigation persists (transitional width); all checked
  pages render fully; no overflow or overlap observed.
- **1024 × 1366:** mobile navigation still shown at this width (the desktop
  breakpoint sits above it); pages render fully; no overflow observed.
- **1366 × 768:** full desktop layout; additionally verified by direct
  signed-in load: /dashboard and /progress render completely (goal ring,
  weekly bars, daily-activity chart fitting its container, achievements) with
  no overflow or clipping.
- RTL/LTR correct at all four widths. **Not checked:** /dashboard and
  /progress layouts at 430/768/1024 (the tester preview is logged out and
  those routes redirect to /login); grid column counts at 768/1024 were
  confirmed from rendered content rather than full-page visual scans
  (tester height-slice limitation).

### Status deltas vs. the main report above
- Mobile verification now covers **375, 390, 430, 768, 1024, 1366** (with the
  caveats stated in each section).
- Deployment status is unchanged: **nothing new was deployed**; production
  still runs `666b930f`. Migration 005 remains a pending owner action, and
  redeploy awaits the owner's «انشر».

### Correction — migration 005 has since been APPLIED (2026-12-09 03:16–03:18 +03)

After the owner reviewed the full SQL and approved application only, migration
005 was executed verbatim in the production Supabase SQL Editor. Result:
**"Success. No rows returned."** Verified three ways: (1) Table Editor —
`history` jsonb NOT NULL default `'[]'::jsonb`, `quiz_state` jsonb NOT NULL
default `'{}'::jsonb`, the 2 existing `user_progress` rows intact with the
defaults filled, `stories` still 12 rows; (2) independent REST probes —
`user_progress?select=history,quiz_state` now returns **200** (it returned 400
before), anonymous reads still return zero rows and an anonymous INSERT is
still rejected (401); (3) the migration contains no policy changes, and RLS
behavior is unchanged. Everywhere the main report and the addendum above say
"005 prepared / not applied / pending owner action", read instead: **applied
and verified**. The only remaining owner action is the redeploy («انشر»),
which has still not been performed.
