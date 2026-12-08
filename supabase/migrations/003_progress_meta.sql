-- TypeLine Arabic — 003: persist per-story completion + resume positions.
-- ADDITIVE ONLY: two new jsonb columns on user_progress with safe defaults.
-- Existing rows and data are untouched. Idempotent (safe to re-run).
alter table public.user_progress
  add column if not exists completed jsonb not null default '{}'::jsonb;
alter table public.user_progress
  add column if not exists resume jsonb not null default '{}'::jsonb;
