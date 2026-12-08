import { describe, it, expect, beforeEach } from 'vitest'
import {
  applyLineResult, defaultProgress, localDay, localYesterday, markLineComplete,
  pronXpAvailable, withXp, LS_KEY, type Progress,
} from './store'
import { mergeIntoLocal, reconcileXp, type CloudState } from './sync'
import { evaluateAchievements, longestStreak } from './achievements'

/* In-memory localStorage so store/sync persistence can be tested in node. */
class MemStorage {
  private m = new Map<string, string>()
  getItem(k: string) { return this.m.get(k) ?? null }
  setItem(k: string, v: string) { this.m.set(k, String(v)) }
  removeItem(k: string) { this.m.delete(k) }
  clear() { this.m.clear() }
}
const mem = new MemStorage()
beforeEach(() => {
  mem.clear()
  Object.defineProperty(globalThis, 'localStorage', { value: mem, configurable: true })
})
const saveLocal = (p: Progress) => mem.setItem(LS_KEY, JSON.stringify(p))

describe('analytics: daily lines are recorded exactly, never derived from XP', () => {
  it('a counted line at 50% accuracy adds 5 XP but exactly 1 line', () => {
    const p = applyLineResult(defaultProgress(), 5, 10, 1000)
    expect(p.linesTyped).toBe(1)
    expect(p.xp).toBe(5) // round(10 * 0.5) — so xp/10 = 0.5 ≠ 1 line
    const today = p.history.find(h => h.day === localDay())
    expect(today?.lines).toBe(1)
    expect(today?.xp).toBe(5)
  })
  it('an uncounted attempt adds neither linesTyped nor the daily line count', () => {
    const p = applyLineResult(defaultProgress(), 5, 10, 1000, { counted: false })
    expect(p.linesTyped).toBe(0)
    expect(p.history.find(h => h.day === localDay())?.lines ?? 0).toBe(0)
    expect(p.correctChars).toBe(5) // raw stats still recorded
  })
  it('quiz/review XP in history does not inflate the line count', () => {
    let p = applyLineResult(defaultProgress(), 10, 10, 1000) // 1 line, 10 XP
    p = withXp(p, 40, 'quiz') // XP from a different source
    expect(p.xp).toBe(50)
    expect(p.history.find(h => h.day === localDay())?.lines).toBe(1)
  })
  it('streak continues from yesterday and resets after a gap', () => {
    const base = { ...defaultProgress(), lastDay: localYesterday(), streak: 3, doneToday: 0 }
    const p = applyLineResult(base, 10, 10, 100)
    expect(p.streak).toBe(4)
    const gap = applyLineResult({ ...base, lastDay: '2000-01-01' }, 10, 10, 100)
    expect(gap.streak).toBe(1)
  })
})

describe('persistent line-level completion (markLineComplete)', () => {
  it('records lines persistently and completes the story only when all lines are done', () => {
    let r = markLineComplete(defaultProgress(), 's1', 0, 3)
    expect(r.progress.completedLines['s1']).toEqual([0])
    expect(r.progress.completed['s1']).toBeUndefined()
    expect(r.justCompletedStory).toBe(false)
    r = markLineComplete(r.progress, 's1', 2, 3)
    expect(r.progress.completed['s1']).toBeUndefined()
    r = markLineComplete(r.progress, 's1', 1, 3)
    expect(r.progress.completedLines['s1']).toEqual([0, 1, 2])
    expect(r.progress.completed['s1']).toBe(true)
    expect(r.justCompletedStory).toBe(true)
  })
  it('is idempotent: re-completing a line changes nothing and never re-awards the bonus', () => {
    let p = defaultProgress()
    for (const i of [0, 1]) p = markLineComplete(p, 's1', i, 2).progress
    expect(p.xp).toBe(25)
    const again = markLineComplete(p, 's1', 0, 2)
    expect(again.progress).toBe(p)
    expect(again.justCompletedStory).toBe(false)
    const bonusEvents = p.xpLog.filter(e => e.reason === 'story-bonus')
    expect(bonusEvents).toHaveLength(1)
    expect(bonusEvents[0].amount).toBe(25)
  })
})

describe('XP integrity', () => {
  it('withXp appends an auditable event; zero awards record nothing', () => {
    const p = withXp(defaultProgress(), 10, 'quiz')
    expect(p.xp).toBe(10)
    expect(p.xpLog).toHaveLength(1)
    expect(p.xpLog[0]).toMatchObject({ amount: 10, reason: 'quiz' })
    const q = withXp(p, 0, 'quiz')
    expect(q.xpLog).toHaveLength(1)
  })
  it('pronunciation XP is available only once per pair per day', () => {
    const today = localDay()
    const p = { ...defaultProgress(), pronAwarded: { 'ship-sheep': today } }
    expect(pronXpAvailable(p, 'ship-sheep', today)).toBe(false)
    expect(pronXpAvailable(p, 'ship-sheep', '1999-01-01')).toBe(true)
    expect(pronXpAvailable(p, 'other-pair', today)).toBe(true)
  })
  it('reconcileXp takes the max of known totals and never sums counter + events', () => {
    expect(reconcileXp(100, 80, 90)).toBe(100)
    expect(reconcileXp(50, 80, null)).toBe(80)
    // Events flushed but the counter push failed on the other device:
    expect(reconcileXp(50, 60, 140)).toBe(140)
    // Events are a subset record of the same awards — never added on top:
    expect(reconcileXp(140, 140, 140)).toBe(140)
  })
})

describe('sync merge rules (per data type)', () => {
  const emptyCloud = (over: Partial<CloudState>): CloudState => ({
    progress: null, savedWords: [], goals: [], profile: null, xpEventsSum: null, ...over,
  })
  it('unions completed lines per story from both sides', () => {
    saveLocal({ ...defaultProgress(), completedLines: { s1: [0, 2], s2: [1] } })
    const merged = mergeIntoLocal(emptyCloud({ completedLines: { s1: [1, 2], s3: [0] } }))
    expect(merged.completedLines['s1']).toEqual([0, 1, 2])
    expect(merged.completedLines['s2']).toEqual([1])
    expect(merged.completedLines['s3']).toEqual([0])
  })
  it('quiz stats keep the record with more attempts, wholesale', () => {
    saveLocal({ ...defaultProgress(), quizStats: { 'cloze-type': { a: 10, c: 9 } } })
    const merged = mergeIntoLocal(emptyCloud({ quizStats: { 'cloze-type': { a: 4, c: 1 }, listening: { a: 3, c: 3 } } }))
    expect(merged.quizStats['cloze-type']).toEqual({ a: 10, c: 9 }) // local kept whole
    expect(merged.quizStats['listening']).toEqual({ a: 3, c: 3 })
  })
  it('pronunciation award days keep the later day per pair', () => {
    saveLocal({ ...defaultProgress(), pronAwarded: { k: '2026-12-01' } })
    const merged = mergeIntoLocal(emptyCloud({ pronAwarded: { k: '2026-12-05', j: '2026-11-01' } }))
    expect(merged.pronAwarded['k']).toBe('2026-12-05')
    expect(merged.pronAwarded['j']).toBe('2026-11-01')
  })
  it('merge never wipes local progress and adopts the cloud level', () => {
    saveLocal({ ...defaultProgress(), xp: 30, linesTyped: 7, level: 'A1' })
    const merged = mergeIntoLocal(emptyCloud({
      progress: { xp: 20, streak: 1, linesTyped: 3, correctChars: 0, totalChars: 0, updatedAt: null },
      profile: { displayName: null, level: 'A2' },
    }))
    expect(merged.xp).toBe(30)
    expect(merged.linesTyped).toBe(7)
    expect(merged.level).toBe('A2')
  })
  it('daily history merges as a union of days with per-day max — never summed, never fabricated', () => {
    saveLocal({
      ...defaultProgress(),
      history: [
        { day: '2026-12-07', xp: 40, lines: 4 },
        { day: '2026-12-08', xp: 25, lines: 3 },
      ],
    })
    const merged = mergeIntoLocal(emptyCloud({
      history: [
        { day: '2026-12-06', xp: 30, lines: 3 },   // cloud-only day: adopted as recorded
        { day: '2026-12-07', xp: 55, lines: 2 },   // shared day: max xp (55), max lines (4) — NOT 95/6
        { day: '2026-12-08', xp: 10 },             // legacy cloud entry without lines: local lines kept
      ],
    }))
    expect(merged.history).toEqual([
      { day: '2026-12-06', xp: 30, lines: 3 },
      { day: '2026-12-07', xp: 55, lines: 4 },
      { day: '2026-12-08', xp: 25, lines: 3 },
    ])
  })
  it('history stays exactly local when the cloud predates migration 005', () => {
    const hist = [{ day: '2026-12-08', xp: 25, lines: 3 }]
    saveLocal({ ...defaultProgress(), history: hist })
    const merged = mergeIntoLocal(emptyCloud({}))
    expect(merged.history).toEqual(hist)
  })
  it('quiz award days keep the later day per story (005 quiz_state)', () => {
    saveLocal({ ...defaultProgress(), quizAwarded: { s1: '2026-12-01' } })
    const merged = mergeIntoLocal(emptyCloud({ quizAwarded: { s1: '2026-12-06', s2: '2026-11-02' } }))
    expect(merged.quizAwarded['s1']).toBe('2026-12-06')
    expect(merged.quizAwarded['s2']).toBe('2026-11-02')
  })
})

describe('achievements are derived from verifiable records', () => {
  it('longestStreak counts consecutive history days', () => {
    const p = {
      ...defaultProgress(),
      history: [
        { day: '2026-12-01', xp: 10 }, { day: '2026-12-02', xp: 10 },
        { day: '2026-12-03', xp: 10 }, { day: '2026-12-05', xp: 10 },
      ],
    }
    expect(longestStreak(p)).toBe(3)
    expect(longestStreak(defaultProgress())).toBe(0)
  })
  it('evaluation reflects actual counters only', () => {
    const fresh = evaluateAchievements(defaultProgress())
    expect(fresh.every(a => !a.earned)).toBe(true)
    const p = { ...defaultProgress(), linesTyped: 60, completed: { s1: true } }
    const ev = evaluateAchievements(p)
    expect(ev.find(a => a.def.code === 'lines-50')?.earned).toBe(true)
    expect(ev.find(a => a.def.code === 'first-story')?.earned).toBe(true)
    expect(ev.find(a => a.def.code === 'stories-12')?.earned).toBe(false)
  })
})
