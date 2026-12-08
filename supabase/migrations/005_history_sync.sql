-- Line by Line — 005: cross-device daily history + quiz award state.
-- ADDITIVE ONLY: two new jsonb columns with safe defaults on user_progress.
-- Existing rows and data are untouched. Idempotent (safe to re-run).
-- Run AFTER 001_init.sql, 002_content_sync.sql, 003_progress_meta.sql and
-- 004_sync_integrity.sql.
--
-- Why: per-day activity history (DayHistory: day, xp, lines) and the
-- per-story quiz-XP award record previously lived only in the browser's
-- localStorage, so daily/weekly charts started fresh on a new device and a
-- quiz's XP could be re-earned on a second device. Storing both on
-- user_progress (already owner-only under RLS from 001) makes them portable
-- with the same per-type merge rules as the other jsonb state. The app
-- degrades gracefully until this runs: sync falls back to the 004 column
-- set and history simply stays local, exactly as before.

-- Per-day activity history: [{ day: 'YYYY-MM-DD', xp: number, lines?: number }, ...]
alter table public.user_progress
  add column if not exists history jsonb not null default '[]'::jsonb;
-- Quiz XP award days per story: { storyId: 'YYYY-MM-DD', ... }
alter table public.user_progress
  add column if not exists quiz_state jsonb not null default '{}'::jsonb;
