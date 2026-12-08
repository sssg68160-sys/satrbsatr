-- Line by Line — 004: sync integrity (line-level completion, quiz stats,
-- pronunciation award state, auditable XP events).
-- ADDITIVE ONLY: new jsonb columns with safe defaults + one new table.
-- Existing rows and data are untouched. Idempotent (safe to re-run).
-- Run AFTER 001_init.sql, 002_content_sync.sql and 003_progress_meta.sql.

-- Per-story line-level completion: { storyId: [lineIndex, ...], ... }
alter table public.user_progress
  add column if not exists completed_lines jsonb not null default '{}'::jsonb;
-- Per-question-type quiz accuracy: { type: {a: attempts, c: correct}, ... }
alter table public.user_progress
  add column if not exists quiz_stats jsonb not null default '{}'::jsonb;
-- Pronunciation listening-XP award days: { pairKey: 'YYYY-MM-DD', ... }
alter table public.user_progress
  add column if not exists pron_state jsonb not null default '{}'::jsonb;

-- Auditable XP ledger: one row per XP award, keyed by a client-generated
-- id so re-flushing the local outbox can never double-count (upsert on id
-- with ignoreDuplicates). user_progress.xp remains the counter of record;
-- this table is the verifiable trail behind it.
create table if not exists public.xp_events (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount int not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_events_user on public.xp_events(user_id, created_at);

alter table public.xp_events enable row level security;
drop policy if exists "xp_events owner" on public.xp_events;
create policy "xp_events owner" on public.xp_events for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
