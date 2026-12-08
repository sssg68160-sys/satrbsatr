import { describe, it, expect } from 'vitest'
import { STORIES, MINIMAL_PAIRS } from '../data/content'

/**
 * Content integrity: the educational content is data, and its published
 * counts (12 stories / 72 lines / 215 words / 12 pairs) are part of the
 * product's claims — these tests keep the claims and the data in lockstep,
 * and catch empty or malformed entries before they reach learners.
 */
describe('content integrity', () => {
  it('matches the published counts exactly', () => {
    expect(STORIES).toHaveLength(12)
    const lines = STORIES.reduce((n, s) => n + s.lines.length, 0)
    expect(lines).toBe(72)
    const uniqueWords = new Set<string>()
    for (const s of STORIES) for (const l of s.lines) for (const w of l.words) uniqueWords.add(w.en.toLowerCase())
    expect(uniqueWords.size).toBe(215)
    expect(MINIMAL_PAIRS).toHaveLength(12)
  })

  it('has unique story ids, valid levels, and complete lines', () => {
    expect(new Set(STORIES.map(s => s.id)).size).toBe(STORIES.length)
    for (const s of STORIES) {
      expect(['A1', 'A2', 'B1']).toContain(s.level)
      expect(s.titleEn.trim()).not.toBe('')
      expect(s.titleAr.trim()).not.toBe('')
      expect(s.lines.length).toBeGreaterThanOrEqual(4)
      for (const l of s.lines) {
        expect(l.en.trim()).not.toBe('')
        expect(l.ar.trim()).not.toBe('')
        // Every line carries at least one dictionary word and a noticing
        // note — the note is the explanation source for practice and quiz
        // feedback, so an empty one would degrade both.
        expect(l.words.length).toBeGreaterThanOrEqual(1)
        expect(l.note.trim()).not.toBe('')
        for (const w of l.words) {
          expect(w.en.trim()).not.toBe('')
          expect(w.ar.trim()).not.toBe('')
          expect(w.ipa.startsWith('/')).toBe(true)
          expect(w.pos.trim()).not.toBe('')
        }
      }
    }
  })

  it('minimal pairs are complete and distinct', () => {
    for (const p of MINIMAL_PAIRS) {
      expect(p.a).not.toBe(p.b)
      for (const f of [p.a, p.b, p.aAr, p.bAr, p.focus, p.focusAr]) expect(f.trim()).not.toBe('')
    }
  })
})
