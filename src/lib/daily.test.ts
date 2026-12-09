import { describe, expect, it } from 'vitest'
import { ALL_WORDS, MINIMAL_PAIRS, STORIES } from '../data/content'
import { CHALLENGE_TYPES, dailyChallenge, hashDay, preferenceLevel, wordOfDay } from './daily'

const dayPlus = (base: string, n: number) => {
  const d = new Date(`${base}T12:00:00`)
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

describe('daily determinism', () => {
  it('hashDay is stable and day-sensitive', () => {
    expect(hashDay('2026-12-09')).toBe(hashDay('2026-12-09'))
    expect(hashDay('2026-12-09')).not.toBe(hashDay('2026-12-10'))
  })
  it('word of the day is a real corpus word with a real story context', () => {
    for (let i = 0; i < 30; i++) {
      const { word, context } = wordOfDay(dayPlus('2026-01-01', i))
      expect(ALL_WORDS.some(w => w.en === word.en)).toBe(true)
      expect(context).not.toBeNull()
      expect(STORIES.some(s => s.id === context!.storyId)).toBe(true)
      expect(context!.lineEn.length).toBeGreaterThan(0)
    }
    expect(wordOfDay('2026-12-09').word.en).toBe(wordOfDay('2026-12-09').word.en)
  })
  it('daily challenge rotates through all four types over 60 days', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) seen.add(dailyChallenge(dayPlus('2026-01-01', i)).type)
    for (const t of CHALLENGE_TYPES) expect(seen.has(t)).toBe(true)
  })
  it('every challenge is internally consistent and solvable', () => {
    for (let i = 0; i < 60; i++) {
      const c = dailyChallenge(dayPlus('2026-03-01', i))
      expect(c.story.lines[c.lineIdx].en).toBe(c.lineEn)
      if (c.type === 'order') {
        const target = c.lineEn.replace(/[.!?]/g, '').split(/\s+/).filter(Boolean)
        expect([...c.tokens!].sort()).toEqual([...target].sort())
      }
      if (c.type === 'cloze') {
        expect(new RegExp(`\\b${c.word!.en}\\b`, 'i').test(c.lineEn)).toBe(true)
      }
      if (c.type === 'translate') {
        expect(c.options).toHaveLength(3)
        expect(c.options!.filter(o => o === c.word!.ar)).toHaveLength(1)
      }
      if (c.type === 'listen') {
        expect(c.pairIdx).toBeGreaterThanOrEqual(0)
        expect(c.pairIdx!).toBeLessThan(MINIMAL_PAIRS.length)
        expect(['a', 'b']).toContain(c.pairTarget)
      }
    }
  })
  it('preferenceLevel maps onboarding answers onto the level scale', () => {
    expect(preferenceLevel('zero')).toBe('A1')
    expect(preferenceLevel('beginner')).toBe('A1')
    expect(preferenceLevel('intermediate')).toBe('A2')
    expect(preferenceLevel('advanced')).toBe('B1')
    expect(preferenceLevel('unknown')).toBeNull()
    expect(preferenceLevel(undefined)).toBeNull()
  })
})
