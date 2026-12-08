import { supabase } from './supabase'
import { loadProgress, localDay, LS_KEY, type DayHistory, type PendingReview, type Progress, type QuizStat, type SavedWord } from './store'
import { earnedCodes } from './achievements'

export interface SyncResult { ok: boolean; message: string }

const NOT_CONFIGURED: SyncResult = { ok: false, message: 'Supabase غير مهيأ؛ يبقى التقدم على هذا الجهاز فقط.' }

/* ------------------------------------------------------------------ types */

interface CloudProgress {
  xp: number; streak: number; linesTyped: number; correctChars: number; totalChars: number;
  updatedAt: string | null
}
export interface CloudSavedWord extends SavedWord { cloudId: string }
interface CloudGoal { day: string; goalLines: number; doneLines: number }

export interface CloudState {
  progress: CloudProgress | null
  savedWords: CloudSavedWord[]
  /** daily_goals rows from the last 30 days, newest first. */
  goals: CloudGoal[]
  profile: { displayName: string | null; level: string } | null
  /**
   * Per-story completion / resume / line-level completion / quiz stats /
   * pronunciation award state. The base schema (001) has none of these;
   * migration 003 added completed+resume and 004 added the rest, so pull
   * degrades gracefully column-set by column-set (see pullCloudState).
   */
  completed?: Record<string, boolean>
  resume?: Record<string, number>
  completedLines?: Record<string, number[]>
  quizStats?: Record<string, QuizStat>
  pronAwarded?: Record<string, string>
  /** Per-day activity history (migration 005). Absent until 005 is applied. */
  history?: DayHistory[]
  /** Quiz XP award days per story (migration 005). Absent until 005 is applied. */
  quizAwarded?: Record<string, string>
  /** Sum of the user's xp_events amounts, or null when the table is absent (004 not applied). */
  xpEventsSum: number | null
}

/* ------------------------------------------------------------ pull (cloud) */

/**
 * Downloads the user's cloud state. Returns null on ANY failure so callers can
 * refuse to push (pushing after a failed pull is exactly how a fresh device
 * used to wipe richer cloud data). Never throws.
 */
export async function pullCloudState(userId: string): Promise<CloudState | null> {
  if (!supabase) return null
  try {
    const since = new Date()
    since.setDate(since.getDate() - 30)
    // Progress is fetched separately so the optional jsonb columns can fall
    // back gracefully on a database that has not run migration 003/004 yet —
    // sync must never break because of optional columns. Widest set first.
    const BASE = 'xp, streak, lines_typed, correct_chars, total_chars, updated_at'
    const SELECTS = [
      `${BASE}, completed, resume, completed_lines, quiz_stats, pron_state, history, quiz_state`,
      `${BASE}, completed, resume, completed_lines, quiz_stats, pron_state`,
      `${BASE}, completed, resume`,
      BASE,
    ]
    let prog = await supabase.from('user_progress').select(SELECTS[0]).eq('user_id', userId).maybeSingle()
    for (let i = 1; prog.error && i < SELECTS.length; i++) {
      prog = await supabase.from('user_progress').select(SELECTS[i]).eq('user_id', userId).maybeSingle()
    }
    const [saved, goals, profile, xpEv] = await Promise.all([
      supabase.from('saved_words')
        .select('id, word, translation_ar, ipa, pos, source_line, interval_days, ease, reps, due_at')
        .eq('user_id', userId),
      supabase.from('daily_goals')
        .select('day, goal_lines, done_lines')
        .eq('user_id', userId).gte('day', localDay(since)).order('day', { ascending: false }),
      supabase.from('profiles')
        .select('display_name, level')
        .eq('id', userId).maybeSingle(),
      // Optional (migration 004): a missing table must not fail the pull.
      supabase.from('xp_events').select('amount').eq('user_id', userId),
    ])
    if (prog.error || saved.error || goals.error || profile.error) return null
    const xpEventsSum = xpEv.error
      ? null
      : (xpEv.data ?? []).reduce((s, r) => s + Number((r as { amount: number }).amount), 0)
    const progRow = prog.data as null | {
      xp: number; streak: number; lines_typed: number; correct_chars: number; total_chars: number;
      updated_at: string; completed?: Record<string, boolean> | null; resume?: Record<string, number> | null;
      completed_lines?: Record<string, number[]> | null; quiz_stats?: Record<string, QuizStat> | null;
      pron_state?: Record<string, string> | null; history?: DayHistory[] | null;
      quiz_state?: Record<string, string> | null
    }
    return {
      progress: progRow ? {
        xp: progRow.xp, streak: progRow.streak, linesTyped: progRow.lines_typed,
        correctChars: progRow.correct_chars, totalChars: progRow.total_chars,
        updatedAt: progRow.updated_at,
      } : null,
      completed: progRow?.completed ?? undefined,
      resume: progRow?.resume ?? undefined,
      completedLines: progRow?.completed_lines ?? undefined,
      quizStats: progRow?.quiz_stats ?? undefined,
      pronAwarded: progRow?.pron_state ?? undefined,
      history: progRow?.history ?? undefined,
      quizAwarded: progRow?.quiz_state ?? undefined,
      xpEventsSum,
      savedWords: (saved.data ?? []).map(r => ({
        cloudId: r.id as string,
        en: r.word as string, ar: r.translation_ar as string,
        ipa: (r.ipa as string) ?? '', pos: (r.pos as string) ?? '',
        source: (r.source_line as string) ?? '',
        srs: {
          intervalDays: Number(r.interval_days), ease: Number(r.ease), reps: Number(r.reps),
          dueAt: new Date(r.due_at as string).getTime(),
        },
      })),
      goals: (goals.data ?? []).map(r => ({
        day: r.day as string, goalLines: Number(r.goal_lines), doneLines: Number(r.done_lines),
      })),
      profile: profile.data
        ? { displayName: (profile.data.display_name as string | null) ?? null, level: profile.data.level as string }
        : null,
    }
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------- merge */

/**
 * XP reconciliation across devices. user_progress.xp is the counter of
 * record; xp_events are an audit trail of the same awards (a subset record,
 * never an additional source), so the reconciled total is the MAX of the
 * known totals — summing them would double-count. The events sum only wins
 * when it exceeds the stored counter, i.e. when a device flushed its events
 * but its counter push failed.
 */
export function reconcileXp(localXp: number, cloudXp: number | null, xpEventsSum: number | null): number {
  return Math.max(localXp, cloudXp ?? 0, xpEventsSum ?? 0)
}

/**
 * Merges cloud state into the local store and persists the result to
 * localStorage (the store's persistence mechanism). Guest/local data is never
 * wiped. Conflict rules are per data type, not one global rule:
 * - monotonic counters (lines/chars): max — they only ever grow;
 * - XP: reconcileXp (max of counter-of-record and audit-trail sum);
 * - completions / completed lines: set union — a completion can never unhappen;
 * - resume positions: per-story max line index;
 * - saved words: union, more advanced SRS state wins per word;
 * - quiz stats: per type, the record with more attempts wins wholesale
 *   (mixing attempts from one side with corrects from the other would
 *   fabricate an accuracy);
 * - pronunciation / quiz award days: per key, the later day wins;
 * - daily history: union of days; a shared day takes the max xp and the max
 *   line count (both sides record the same underlying activity, so summing
 *   would double-count; a day only one side has is adopted as recorded —
 *   nothing is ever reconstructed or invented);
 * - streak/lastDay: the side with the more recent activity day wins.
 */
export function mergeIntoLocal(cloud: CloudState): Progress {
  const local = loadProgress()
  const today = localDay()
  const merged: Progress = { ...local }

  merged.xp = reconcileXp(local.xp, cloud.progress?.xp ?? null, cloud.xpEventsSum)
  if (cloud.progress) {
    merged.linesTyped = Math.max(local.linesTyped, cloud.progress.linesTyped)
    merged.correctChars = Math.max(local.correctChars, cloud.progress.correctChars)
    merged.totalChars = Math.max(local.totalChars, cloud.progress.totalChars)
  }
  if (cloud.profile?.level) merged.level = cloud.profile.level

  // Streak: the cloud's most recent activity day comes from daily_goals
  // (fallback: user_progress.updated_at). If local activity is older, the
  // cloud streak/lastDay describe the learner's real chain.
  const sortedGoalDays = cloud.goals.map(g => g.day).sort()
  const cloudLastDay = sortedGoalDays.length
    ? sortedGoalDays[sortedGoalDays.length - 1]
    : (cloud.progress?.updatedAt ? cloud.progress.updatedAt.slice(0, 10) : '')
  if (cloud.progress && cloudLastDay && local.lastDay < cloudLastDay) {
    merged.streak = cloud.progress.streak
    merged.lastDay = cloudLastDay
  } else if (cloud.progress) {
    merged.streak = Math.max(local.streak, cloud.progress.streak)
  }

  // Daily goal: only compare against today's row; a stale local doneToday
  // (from a previous lastDay) counts as 0 for today.
  const localDoneToday = local.lastDay === today ? local.doneToday : 0
  const cloudToday = cloud.goals.find(g => g.day === today)
  if (cloudToday) {
    merged.doneToday = Math.max(localDoneToday, cloudToday.doneLines)
    if (cloudToday.goalLines > 0) merged.goal = cloudToday.goalLines
    if (merged.lastDay < today) merged.lastDay = today
  } else {
    merged.doneToday = localDoneToday
  }

  // Completed stories: union. Resume positions: per-story max line index.
  merged.completed = { ...(cloud.completed ?? {}), ...local.completed }
  const resume: Record<string, number> = { ...local.resume }
  for (const [storyId, line] of Object.entries(cloud.resume ?? {})) {
    resume[storyId] = Math.max(resume[storyId] ?? 0, line)
  }
  merged.resume = resume

  // Completed lines: per-story set union (sorted) — line-level completions
  // earned on any device are all preserved.
  const completedLines: Record<string, number[]> = {}
  const storyIds = new Set([...Object.keys(local.completedLines), ...Object.keys(cloud.completedLines ?? {})])
  for (const sid of storyIds) {
    completedLines[sid] = [...new Set([...(local.completedLines[sid] ?? []), ...((cloud.completedLines ?? {})[sid] ?? [])])].sort((a, b) => a - b)
  }
  merged.completedLines = completedLines

  // Quiz stats: per type, keep the side with more attempts as a whole record.
  const quizStats: Record<string, QuizStat> = { ...local.quizStats }
  for (const [type, cs] of Object.entries(cloud.quizStats ?? {})) {
    if (!quizStats[type] || cs.a > quizStats[type].a) quizStats[type] = cs
  }
  merged.quizStats = quizStats

  // Pronunciation award days: per pair, the later day wins (ISO days compare
  // lexicographically).
  const pronAwarded: Record<string, string> = { ...local.pronAwarded }
  for (const [key, day] of Object.entries(cloud.pronAwarded ?? {})) {
    if (!pronAwarded[key] || day > pronAwarded[key]) pronAwarded[key] = day
  }
  merged.pronAwarded = pronAwarded

  // Quiz award days: per story, the later day wins (same rule as pron_state).
  const quizAwarded: Record<string, string> = { ...local.quizAwarded }
  for (const [key, day] of Object.entries(cloud.quizAwarded ?? {})) {
    if (!quizAwarded[key] || day > quizAwarded[key]) quizAwarded[key] = day
  }
  merged.quizAwarded = quizAwarded

  // Daily history (migration 005): union of days, per-day max for xp and
  // lines. A legacy entry without a line count keeps whichever side recorded
  // one. Capped at the most recent 370 days so the jsonb stays bounded.
  if (cloud.history) {
    const byDay = new Map<string, DayHistory>()
    for (const h of local.history) byDay.set(h.day, h)
    for (const h of cloud.history) {
      const ex = byDay.get(h.day)
      if (!ex) { byDay.set(h.day, h); continue }
      const lines = ex.lines === undefined ? h.lines
        : h.lines === undefined ? ex.lines
        : Math.max(ex.lines, h.lines)
      byDay.set(h.day, { day: h.day, xp: Math.max(ex.xp, h.xp), ...(lines !== undefined ? { lines } : {}) })
    }
    merged.history = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-370)
  }

  // Saved words: union keyed like the store (lowercase English). For a word
  // present on both sides keep the more advanced SRS state: later due date,
  // then more repetitions.
  const saved: Record<string, SavedWord> = { ...local.saved }
  for (const cw of cloud.savedWords) {
    const { cloudId: _cloudId, ...word } = cw
    const key = word.en.toLowerCase()
    const existing = saved[key]
    if (!existing
      || word.srs.dueAt > existing.srs.dueAt
      || (word.srs.dueAt === existing.srs.dueAt && word.srs.reps > existing.srs.reps)) {
      saved[key] = word
    }
  }
  merged.saved = saved

  // The pendingReviews / xpLog / pendingAttempts outboxes stay local-only
  // until flushed by push. (history and quizAwarded sync via migration 005
  // columns when present; on a pre-005 database they simply stay local.)
  try { localStorage.setItem(LS_KEY, JSON.stringify(merged)) } catch { /* storage full/blocked: merged state still returned */ }
  return merged
}

/* ------------------------------------------------------------- push (local) */

/**
 * Inserts queued vocabulary_reviews rows (the local pendingReviews outbox)
 * into the cloud and removes ONLY the successfully inserted entries from the
 * outbox. saved_word_id is resolved from the user's cloud saved_words when a
 * matching row exists, otherwise null (the schema allows it).
 */
export async function flushPendingReviews(userId: string): Promise<{ ok: boolean; flushed: number }> {
  if (!supabase) return { ok: false, flushed: 0 }
  const entries = loadProgress().pendingReviews
  if (!entries.length) return { ok: true, flushed: 0 }
  const idByWord = new Map<string, string>()
  const { data } = await supabase.from('saved_words').select('id, word').eq('user_id', userId)
  for (const r of data ?? []) idByWord.set((r.word as string).toLowerCase(), r.id as string)
  const flushed: PendingReview[] = []
  let failed = false
  for (const entry of entries) {
    const { error } = await supabase.from('vocabulary_reviews').insert({
      user_id: userId,
      saved_word_id: idByWord.get(entry.word.toLowerCase()) ?? null,
      grade: entry.grade,
      reviewed_at: new Date(entry.at).toISOString(),
    })
    if (error) failed = true
    else flushed.push(entry)
  }
  if (flushed.length) {
    const current = loadProgress()
    const remaining = current.pendingReviews.filter(r =>
      !flushed.some(f => f.word === r.word && f.grade === r.grade && f.at === r.at))
    try { localStorage.setItem(LS_KEY, JSON.stringify({ ...current, pendingReviews: remaining })) } catch { /* ignore */ }
  }
  return { ok: !failed, flushed: flushed.length }
}

/**
 * Flushes the local XP-event outbox into xp_events (migration 004). The
 * event id is the table's primary key and the upsert ignores duplicates, so
 * re-flushing after a crash can never double-count. A missing table (004 not
 * applied yet) is a silent skip — events stay queued locally.
 */
export async function flushXpEvents(userId: string): Promise<{ ok: boolean; flushed: number }> {
  if (!supabase) return { ok: false, flushed: 0 }
  const events = loadProgress().xpLog
  if (!events.length) return { ok: true, flushed: 0 }
  const { error } = await supabase.from('xp_events').upsert(
    events.map(e => ({ id: e.id, user_id: userId, amount: e.amount, reason: e.reason, created_at: new Date(e.at).toISOString() })),
    { onConflict: 'id', ignoreDuplicates: true },
  )
  if (error) {
    if (/xp_events|relation|does not exist|schema cache/i.test(error.message ?? '')) return { ok: true, flushed: 0 }
    return { ok: false, flushed: 0 }
  }
  const current = loadProgress()
  const remaining = current.xpLog.filter(e => !events.some(f => f.id === e.id))
  try { localStorage.setItem(LS_KEY, JSON.stringify({ ...current, xpLog: remaining })) } catch { /* ignore */ }
  return { ok: true, flushed: events.length }
}

/**
 * Flushes queued typing attempts (recorded while offline or after a failed
 * insert) into typing_attempts. Only a fully successful batch is dequeued;
 * on failure the queue stays intact for the next sync.
 */
export async function flushPendingAttempts(userId: string): Promise<{ ok: boolean; flushed: number }> {
  if (!supabase) return { ok: false, flushed: 0 }
  const queue = loadProgress().pendingAttempts
  if (!queue.length) return { ok: true, flushed: 0 }
  const { error } = await supabase.from('typing_attempts').insert(queue.map(a => ({
    user_id: userId, session_id: a.sessionId, line_en: a.lineEn,
    correct_chars: a.correct, total_chars: a.total, errors: a.errors, elapsed_ms: a.elapsedMs,
    created_at: new Date(a.at).toISOString(),
  })))
  if (error) return { ok: false, flushed: 0 }
  const current = loadProgress()
  const remaining = current.pendingAttempts.filter(a => !queue.some(q => q.at === a.at && q.lineEn === a.lineEn))
  try { localStorage.setItem(LS_KEY, JSON.stringify({ ...current, pendingAttempts: remaining })) } catch { /* ignore */ }
  return { ok: true, flushed: queue.length }
}

/**
 * Uploads the current local state. Every call's error is checked and named in
 * the returned message — success is only claimed when everything succeeded.
 */
export async function pushCloudState(userId: string): Promise<SyncResult> {
  if (!supabase) return NOT_CONFIGURED
  const failures: string[] = []
  const p = loadProgress()
  const today = localDay()
  const doneToday = p.lastDay === today ? p.doneToday : 0

  // Optional jsonb columns are stripped progressively if the database has
  // not run migration 004 (completed_lines/quiz_stats/pron_state) or 003
  // (completed/resume) yet, so core progress always syncs.
  const fullRow: Record<string, unknown> = {
    user_id: userId, xp: p.xp, streak: p.streak, lines_typed: p.linesTyped,
    correct_chars: p.correctChars, total_chars: p.totalChars, updated_at: new Date().toISOString(),
    completed: p.completed, resume: p.resume,
    completed_lines: p.completedLines, quiz_stats: p.quizStats, pron_state: p.pronAwarded,
    history: p.history, quiz_state: p.quizAwarded,
  }
  let progErr = (await supabase.from('user_progress').upsert(fullRow)).error
  if (progErr) {
    const no005 = { ...fullRow }
    delete no005.history; delete no005.quiz_state
    progErr = (await supabase.from('user_progress').upsert(no005)).error
    if (progErr) {
      const no004 = { ...no005 }
      delete no004.completed_lines; delete no004.quiz_stats; delete no004.pron_state
      progErr = (await supabase.from('user_progress').upsert(no004)).error
      if (progErr) {
        const base = { ...no004 }
        delete base.completed; delete base.resume
        progErr = (await supabase.from('user_progress').upsert(base)).error
      }
    }
  }
  if (progErr) failures.push('بيانات التقدم')

  const { error: goalErr } = await supabase.from('daily_goals').upsert(
    { user_id: userId, day: today, goal_lines: p.goal, done_lines: doneToday },
    { onConflict: 'user_id,day' },
  )
  if (goalErr) failures.push('هدف اليوم')

  const words = Object.values(p.saved)
  if (words.length) {
    const { error: wordsErr } = await supabase.from('saved_words').upsert(words.map(s => ({
      user_id: userId, word: s.en, translation_ar: s.ar, ipa: s.ipa, pos: s.pos,
      source_line: s.source, interval_days: s.srs.intervalDays, ease: s.srs.ease,
      reps: s.srs.reps, due_at: new Date(s.srs.dueAt).toISOString(),
    })), { onConflict: 'user_id,word' })
    if (wordsErr) failures.push('الكلمات المحفوظة')
  }

  const flush = await flushPendingReviews(userId)
  if (!flush.ok) failures.push('سجل المراجعات')

  const xpFlush = await flushXpEvents(userId)
  if (!xpFlush.ok) failures.push('سجل النقاط')

  const attFlush = await flushPendingAttempts(userId)
  if (!attFlush.ok) failures.push('محاولات الكتابة المعلّقة')

  // Achievements: derived from verifiable records; the table's unique
  // (user_id, code) constraint + ignoreDuplicates makes this idempotent.
  const codes = earnedCodes(p)
  if (codes.length) {
    const { error: achErr } = await supabase.from('achievements').upsert(
      codes.map(code => ({ user_id: userId, code })),
      { onConflict: 'user_id,code', ignoreDuplicates: true },
    )
    if (achErr) failures.push('الإنجازات')
  }

  if (failures.length) {
    return {
      ok: false,
      message: `تمت مزامنة جزء من بياناتك، لكن تعذّر حفظ: ${failures.join('، ')}. بياناتك محفوظة على هذا الجهاز وستتم إعادة المحاولة لاحقًا.`,
    }
  }
  return { ok: true, message: 'تمت المزامنة: حُفظ تقدمك وكلماتك في حسابك.' }
}

/* ----------------------------------------------------------------- migrate */

/**
 * Full two-way sync for a signed-in user: pull cloud state, merge it into the
 * local store (never wiping guest progress), ensure the profile row, then push
 * the merged state back up. If the pull fails, NOTHING is pushed — that is
 * what prevents a fresh device from overwriting richer cloud data.
 * Safe to call repeatedly (Profile's manual sync button uses it too).
 */
export async function migrateGuestProgress(userId: string): Promise<SyncResult> {
  if (!supabase) return NOT_CONFIGURED
  const cloud = await pullCloudState(userId)
  if (!cloud) {
    return {
      ok: false,
      message: 'تعذّر جلب بياناتك المحفوظة في السحابة، لذا لم تتم أي مزامنة حتى لا يضيع تقدمك. تحقق من الاتصال وحاول مجددًا.',
    }
  }
  mergeIntoLocal(cloud)

  const failures: string[] = []
  // Ensure the profiles row exists and carry the display name from the auth
  // metadata when the user provided one (e.g. Google sign-in). The level is
  // written from the local store: mergeIntoLocal has just adopted the cloud
  // level when one existed, so writing it back is consistent either way.
  let displayName: string | null = null
  try {
    const { data } = await supabase.auth.getUser()
    const meta = data.user?.user_metadata ?? {}
    displayName = (typeof meta.full_name === 'string' && meta.full_name)
      || (typeof meta.name === 'string' && meta.name) || null
  } catch { /* metadata is best-effort only */ }
  const profileRow: { id: string; display_name?: string; level: string } = { id: userId, level: loadProgress().level || 'A1' }
  if (displayName) profileRow.display_name = displayName
  const { error: profileErr } = await supabase.from('profiles').upsert(profileRow)
  if (profileErr) failures.push('الملف الشخصي')

  const push = await pushCloudState(userId)
  if (!push.ok) return push
  if (failures.length) {
    return { ok: false, message: `تمت مزامنة تقدمك وكلماتك، لكن تعذّر حفظ: ${failures.join('، ')}.` }
  }
  return { ok: true, message: 'تمت المزامنة: دُمج تقدم هذا الجهاز مع حسابك وحُفظ في السحابة.' }
}

/* ------------------------------------------------------------ attempt logging */

export interface TypingAttemptInput {
  storyId?: string | null
  lineEn: string
  correct: number
  total: number
  errors: number
  elapsedMs: number
}

/**
 * Inserts one row into typing_attempts (session_id null — the schema allows
 * it; the 001 schema has no story_id column on this table, so storyId is
 * accepted for API completeness but not persisted). Called from Typing.tsx
 * for every counted line completion when a user is signed in; fire-and-forget
 * there, so a network failure never blocks learning.
 */
export async function logTypingAttempt(userId: string, attempt: TypingAttemptInput): Promise<SyncResult> {
  if (!supabase) return NOT_CONFIGURED
  const { error } = await supabase.from('typing_attempts').insert({
    user_id: userId,
    session_id: null,
    line_en: attempt.lineEn,
    correct_chars: attempt.correct,
    total_chars: attempt.total,
    errors: attempt.errors,
    elapsed_ms: attempt.elapsedMs,
  })
  return error
    ? { ok: false, message: `تعذّر تسجيل المحاولة: ${error.message}` }
    : { ok: true, message: 'تم تسجيل المحاولة.' }
}

/**
 * Like logTypingAttempt, but a failed insert (offline, transient error) is
 * queued in the local pendingAttempts outbox instead of being lost; the next
 * pushCloudState flushes the queue. Never throws and never blocks learning.
 */
export async function logAttemptQueued(userId: string, attempt: TypingAttemptInput & { sessionId?: string | null }): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('typing_attempts').insert({
    user_id: userId,
    session_id: attempt.sessionId ?? null,
    line_en: attempt.lineEn,
    correct_chars: attempt.correct,
    total_chars: attempt.total,
    errors: attempt.errors,
    elapsed_ms: attempt.elapsedMs,
  })
  if (!error) return
  const current = loadProgress()
  const queue = [...current.pendingAttempts, {
    lineEn: attempt.lineEn, correct: attempt.correct, total: attempt.total,
    errors: attempt.errors, elapsedMs: attempt.elapsedMs,
    sessionId: attempt.sessionId ?? null, at: Date.now(),
  }].slice(-200)
  try { localStorage.setItem(LS_KEY, JSON.stringify({ ...current, pendingAttempts: queue })) } catch { /* ignore */ }
}

/**
 * Opens a learning_sessions row and returns its id (or null on failure), so a
 * future Typing.tsx wiring can attach attempts to a session.
 */
export async function startLearningSession(userId: string, storyId?: string | null): Promise<string | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('learning_sessions')
    .insert({ user_id: userId, story_id: storyId ?? null })
    .select('id').single()
  return error || !data ? null : (data.id as string)
}

/** Closes a learning_sessions row previously opened with startLearningSession. */
export async function endLearningSession(sessionId: string): Promise<void> {
  if (!supabase) return
  await supabase.from('learning_sessions')
    .update({ ended_at: new Date().toISOString() }).eq('id', sessionId)
}
