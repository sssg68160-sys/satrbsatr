import { useEffect, useState } from 'react'
import type { Grade, SrsState } from './srs'

// Storage key kept from the first release so existing learners keep their saved progress.
export const LS_KEY = 'typeline_ar_v1'
export interface SavedWord { en: string; ar: string; ipa: string; pos: string; source: string; srs: SrsState }
export interface PendingReview { word: string; grade: Grade; at: number }
/** One awarded-XP event, kept locally until flushed to xp_events (migration 004). */
export interface XpEvent { id: string; amount: number; reason: string; at: number }
/** A typing attempt that could not be written to the cloud yet (offline/failure). */
export interface QueuedAttempt { lineEn: string; correct: number; total: number; errors: number; elapsedMs: number; sessionId: string | null; at: number }
export interface QuizStat { a: number; c: number }
/**
 * Onboarding answers (welcome flow). Stored ONLY inside this local progress
 * object: the sync engine serializes named fields, so preferences never
 * leave the device and never disturb the cloud merge. Level and daily-goal
 * answers are ALSO written through to the existing `level` / `goal` fields,
 * which do sync through their existing channels.
 */
export interface Preferences {
  level?: string; goal?: string; skills?: string[];
  minutesPerDay?: number; source?: string;
  doneAt: number; skipped?: boolean;
}
/** localStorage flag: the visitor has seen the welcome screen once. */
export const WELCOMED_KEY = 'lbl_welcomed_v1'
export interface DayHistory { day: string; xp: number; /** Exact counted lines that day. Absent on entries recorded before line tracking existed. */ lines?: number }
export interface Progress {
  xp: number; streak: number; lastDay: string; goal: number; doneToday: number;
  linesTyped: number; correctChars: number; totalChars: number; elapsedMs: number;
  completed: Record<string, boolean>; resume: Record<string, number>;
  /** Line-level completion: storyId -> sorted line indices actually completed. */
  completedLines: Record<string, number[]>;
  saved: Record<string, SavedWord>; history: DayHistory[];
  pendingReviews: PendingReview[]; quizAwarded: Record<string, string>;
  /** Per-pair day of the last XP-awarding listening session (farming cap). */
  pronAwarded: Record<string, string>;
  /** Per-question-type quiz accuracy: type -> {a: attempts, c: correct}. */
  quizStats: Record<string, QuizStat>;
  reviewsDone: number; level: string;
  xpLog: XpEvent[]; pendingAttempts: QueuedAttempt[];
  /** Onboarding preferences (local-only, see Preferences). Absent until answered. */
  preferences?: Preferences;
  /** Daily-challenge completion by local day (local-only, like preferences). */
  dailyDone: Record<string, boolean>
}
/** Local calendar day (YYYY-MM-DD) — streaks and daily goals follow the learner's own timezone. */
export function localDay(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export function localYesterday(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return localDay(d)
}
export const defaultProgress = (): Progress => ({
  xp: 0, streak: 0, lastDay: '', goal: 10, doneToday: 0, linesTyped: 0,
  correctChars: 0, totalChars: 0, elapsedMs: 0, completed: {}, resume: {}, completedLines: {},
  saved: {}, history: [], pendingReviews: [], quizAwarded: {}, pronAwarded: {}, quizStats: {},
  reviewsDone: 0, level: 'A1', xpLog: [], pendingAttempts: [], dailyDone: {},
})
export function newId(): string {
  try { return crypto.randomUUID() } catch { return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }
}
/**
 * Adds XP and appends an auditable XP event (flushed to the xp_events table
 * on sync; the event id makes the flush idempotent). Every XP award in the
 * app must go through here or recordLine so no points exist without a record.
 */
export function withXp(p: Progress, amount: number, reason: string): Progress {
  if (amount === 0) return p
  const ev: XpEvent = { id: newId(), amount, reason, at: Date.now() }
  return { ...p, xp: p.xp + amount, xpLog: [...p.xpLog, ev].slice(-500) }
}
/**
 * Pure reducer behind useProgress().recordLine — extracted so the analytics
 * rules are unit-testable. History records the day's XP and, independently,
 * the day's exact counted-line total: lines are NEVER derived from XP.
 */
export function applyLineResult(p: Progress, correct: number, total: number, ms: number, opts?: { counted?: boolean; xp?: number }): Progress {
  const counted = opts?.counted ?? true
  const xpAward = opts?.xp ?? (total > 0 ? Math.round(10 * (correct / total)) : 0)
  const today = localDay()
  const isNewDay = p.lastDay !== today
  const yesterday = localYesterday()
  const prev = p.history.find(h => h.day === today)
  const entry: DayHistory = {
    day: today,
    xp: (prev?.xp ?? 0) + xpAward,
    lines: (prev?.lines ?? 0) + (counted ? 1 : 0),
  }
  const history = [...p.history.filter(h => h.day !== today), entry]
  const withStats: Progress = {
    ...p, correctChars: p.correctChars + correct, totalChars: p.totalChars + total,
    elapsedMs: p.elapsedMs + ms, history,
  }
  const awarded = xpAward !== 0 ? withXp(withStats, xpAward, 'line') : withStats
  if (!counted) return awarded
  return {
    ...awarded, lastDay: today, doneToday: isNewDay ? 1 : p.doneToday + 1,
    streak: isNewDay ? (p.lastDay === yesterday ? p.streak + 1 : 1) : p.streak,
    linesTyped: p.linesTyped + 1,
  }
}
/**
 * Marks one story line completed in the persistent record. Idempotent: an
 * already-recorded line changes nothing (no duplicate counters, no duplicate
 * XP). The story is marked completed — and its one-time +25 bonus awarded —
 * only when every line is present in the record.
 */
export function markLineComplete(p: Progress, storyId: string, lineIdx: number, totalLines: number): { progress: Progress; justCompletedStory: boolean } {
  const existing = p.completedLines[storyId] ?? []
  if (existing.includes(lineIdx)) return { progress: p, justCompletedStory: false }
  const lines = [...existing, lineIdx].sort((a, b) => a - b)
  let next: Progress = { ...p, completedLines: { ...p.completedLines, [storyId]: lines } }
  let justCompletedStory = false
  if (lines.length >= totalLines && !p.completed[storyId]) {
    next = withXp({ ...next, completed: { ...next.completed, [storyId]: true }, resume: { ...next.resume, [storyId]: 0 } }, 25, 'story-bonus')
    justCompletedStory = true
  }
  return { progress: next, justCompletedStory }
}
/** Listening-test XP may be earned once per pair per day (anti-farming cap). */
export function pronXpAvailable(p: Progress, pairKey: string, today: string): boolean {
  return p.pronAwarded[pairKey] !== today
}
export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return defaultProgress()
    return { ...defaultProgress(), ...(JSON.parse(raw) as Progress) }
  } catch { return defaultProgress() }
}
export function useProgress() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(progress))
      // Announce the write so the sync engine can show "pending" at once
      // instead of claiming "synced" until its next 15 s tick.
      window.dispatchEvent(new Event('typeline:local-changed'))
    } catch { /* storage full/blocked */ }
  }, [progress])
  // A background cloud refresh (syncEngine) may merge newer state from
  // another device into the store; reload so this page shows it without a
  // manual refresh. The engine only merges when no local changes are
  // unsynced, so reloading cannot discard local work.
  useEffect(() => {
    const onMerged = () => setProgress(loadProgress())
    window.addEventListener('typeline:cloud-merged', onMerged)
    return () => { window.removeEventListener('typeline:cloud-merged', onMerged) }
  }, [])
  const update = (fn: (p: Progress) => Progress) => setProgress(p => fn({ ...p }))
  /**
   * Record one attempted line (see applyLineResult for the exact rules).
   * Only `counted` lines advance linesTyped, the daily goal and the streak.
   */
  const recordLine = (correct: number, total: number, ms: number, opts?: { counted?: boolean; xp?: number }) =>
    update(p => applyLineResult(p, correct, total, ms, opts))
  return { progress, setProgress, update, recordLine }
}
export function speak(text: string, rate = 1) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'; u.rate = rate
  window.speechSynthesis.speak(u)
}
