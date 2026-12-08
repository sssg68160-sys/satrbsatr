import { describe, it, expect } from 'vitest'
import { wpm, accuracy } from './calc'
import { schedule, newSrs } from './srs'
import { makeCloze, checkCloze } from './cloze'

describe('wpm & accuracy', () => {
  it('computes wpm as (chars/5) per minute', () => {
    expect(wpm(250, 60000)).toBe(50)
    expect(wpm(0, 60000)).toBe(0)
    expect(wpm(100, 0)).toBe(0)
  })
  it('computes accuracy percentage', () => {
    expect(accuracy(90, 100)).toBe(90)
    expect(accuracy(0, 0)).toBe(100)
  })
})

describe('spaced repetition scheduling', () => {
  const now = 1_700_000_000_000
  it('again resets reps and reschedules in 10 minutes', () => {
    const s = schedule({ intervalDays: 6, ease: 2.5, reps: 3, dueAt: now }, 'again', now)
    expect(s.reps).toBe(0)
    expect(s.dueAt).toBe(now + 600000)
  })
  it('good grows the interval across reps', () => {
    const s1 = schedule(newSrs(), 'good', now)
    expect(s1.intervalDays).toBe(1)
    const s2 = schedule(s1, 'good', now)
    expect(s2.intervalDays).toBe(6)
    const s3 = schedule(s2, 'good', now)
    expect(s3.intervalDays).toBeGreaterThan(6)
    expect(s3.dueAt).toBe(now + s3.intervalDays * 86400000)
  })
  it('hard grows slower than good', () => {
    const base = { intervalDays: 6, ease: 2.5, reps: 3, dueAt: now }
    expect(schedule(base, 'hard', now).intervalDays).toBeLessThan(schedule(base, 'good', now).intervalDays)
  })
})

describe('cloze', () => {
  it('blanks the keyword and checks case-insensitively', () => {
    const c = makeCloze('Sara cannot find her key.', ['find', 'key'])
    expect(c?.answer).toBe('find')
    expect(c?.text).toContain('_____')
    expect(checkCloze(' FIND ', 'find')).toBe(true)
    expect(checkCloze('found', 'find')).toBe(false)
  })
  it('returns null when no keyword matches', () => {
    expect(makeCloze('Hello world.', ['zebra'])).toBeNull()
  })
})
