-- TypeLine Arabic — initial schema. Run in Supabase SQL editor or via `supabase db push`.
create extension if not exists "pgcrypto";

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text, level text not null default 'A1' check (level in ('A1','A2','B1')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.stories (
  id text primary key, kind text not null check (kind in ('story','dialogue')),
  title_en text not null, title_ar text not null,
  level text not null check (level in ('A1','A2','B1')), situation text, minutes int not null default 5,
  created_at timestamptz not null default now()
);
create table public.story_lines (
  id uuid primary key default gen_random_uuid(),
  story_id text not null references public.stories(id) on delete cascade,
  position int not null, en text not null, ar text not null,
  words jsonb not null default '[]'::jsonb, note text not null default '',
  unique (story_id, position)
);
create table public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  word text not null unique, translation_ar text not null, ipa text not null default '', pos text not null default ''
);
create table public.saved_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null, translation_ar text not null, ipa text not null default '', pos text not null default '',
  source_line text not null default '', interval_days numeric not null default 0,
  ease numeric not null default 2.5, reps int not null default 0, due_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, word)
);
create table public.vocabulary_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  saved_word_id uuid references public.saved_words(id) on delete cascade,
  grade text not null check (grade in ('again','hard','good')),
  reviewed_at timestamptz not null default now()
);
create table public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  story_id text references public.stories(id) on delete set null,
  started_at timestamptz not null default now(), ended_at timestamptz
);
create table public.typing_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.learning_sessions(id) on delete cascade,
  line_en text not null, correct_chars int not null default 0, total_chars int not null default 0,
  errors int not null default 0, elapsed_ms int not null default 0,
  created_at timestamptz not null default now()
);
create table public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp int not null default 0, streak int not null default 0, lines_typed int not null default 0,
  correct_chars int not null default 0, total_chars int not null default 0,
  updated_at timestamptz not null default now()
);
create table public.daily_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date, goal_lines int not null default 10, done_lines int not null default 0,
  unique (user_id, day)
);
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null, earned_at timestamptz not null default now(), unique (user_id, code)
);
create table public.pronunciation_exercises (
  id uuid primary key default gen_random_uuid(),
  word_a text not null, word_b text not null, a_ar text not null default '', b_ar text not null default '',
  focus text not null, focus_ar text not null default ''
);

create index idx_story_lines_story on public.story_lines(story_id, position);
create index idx_saved_words_user_due on public.saved_words(user_id, due_at);
create index idx_reviews_user on public.vocabulary_reviews(user_id, reviewed_at);
create index idx_attempts_user on public.typing_attempts(user_id, created_at);
create index idx_sessions_user on public.learning_sessions(user_id, started_at);

create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_saved_updated before update on public.saved_words for each row execute function public.set_updated_at();
create trigger trg_progress_updated before update on public.user_progress for each row execute function public.set_updated_at();

-- Create a profile row automatically on sign-up.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles (id) values (new.id) on conflict (id) do nothing; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row Level Security: enabled everywhere. Public content is readable by all;
-- every private table is owner-only via auth.uid().
alter table public.profiles enable row level security;
alter table public.stories enable row level security;
alter table public.story_lines enable row level security;
alter table public.vocabulary enable row level security;
alter table public.saved_words enable row level security;
alter table public.vocabulary_reviews enable row level security;
alter table public.learning_sessions enable row level security;
alter table public.typing_attempts enable row level security;
alter table public.user_progress enable row level security;
alter table public.daily_goals enable row level security;
alter table public.achievements enable row level security;
alter table public.pronunciation_exercises enable row level security;

create policy "stories public read" on public.stories for select using (true);
create policy "lines public read" on public.story_lines for select using (true);
create policy "vocab public read" on public.vocabulary for select using (true);
create policy "pron public read" on public.pronunciation_exercises for select using (true);

create policy "profiles owner" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "saved_words owner" on public.saved_words for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reviews owner" on public.vocabulary_reviews for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sessions owner" on public.learning_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "attempts owner" on public.typing_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "progress owner" on public.user_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals owner" on public.daily_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "achievements owner" on public.achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
