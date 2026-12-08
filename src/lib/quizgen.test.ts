import { describe, it, expect } from 'vitest'
import { STORIES } from '../data/content'
import { buildQuiz, gradeQuestion } from './quizgen'
import type { QuizQuestion } from './quizgen'

const story = STORIES[0]
const quiz = buildQuiz(story)

const choiceQuestions = quiz.filter(
  (q): q is Extract<QuizQuestion, { options: string[] }> => 'options' in q,
)

describe('buildQuiz', () => {
  it('returns at least 8 questions covering at least 5 distinct types', () => {
    expect(quiz.length).toBeGreaterThanOrEqual(8)
    const types = new Set(quiz.map(q => q.type))
    expect(types.size).toBeGreaterThanOrEqual(5)
  })

  it('is deterministic for the same story', () => {
    expect(buildQuiz(story)).toEqual(quiz)
  })

  it('never repeats the identical question type on the same line', () => {
    const seen = new Set<string>()
    for (const q of quiz) {
      const key = `${q.lineIndex}:${q.type}`
      expect(seen.has(key)).toBe(false)
      seen.add(key)
    }
  })

  it('builds a valid quiz for every story', () => {
    for (const s of STORIES) {
      const qs = buildQuiz(s)
      expect(qs.length).toBeGreaterThanOrEqual(8)
      expect(new Set(qs.map(q => q.type)).size).toBeGreaterThanOrEqual(5)
    }
  })
})

describe('multiple-choice questions', () => {
  it('have unique options containing the answer exactly once', () => {
    expect(choiceQuestions.length).toBeGreaterThan(0)
    for (const q of choiceQuestions) {
      expect(new Set(q.options).size).toBe(q.options.length)
      const answer = 'answer' in q ? q.answer : ''
      expect(q.options.filter(o => o === answer)).toHaveLength(1)
    }
  })

  it('grade the correct option true and a wrong option false', () => {
    for (const q of choiceQuestions) {
      const answer = 'answer' in q ? q.answer : ''
      expect(gradeQuestion(q, answer)).toBe(true)
      const wrong = q.options.find(o => o !== answer)
      expect(wrong).toBeDefined()
      expect(gradeQuestion(q, wrong!)).toBe(false)
    }
  })
})

describe('word-order questions', () => {
  const wordOrder = quiz.filter(q => q.type === 'word-order')

  it('exist and are shuffled away from the correct order', () => {
    expect(wordOrder.length).toBeGreaterThan(0)
    for (const q of wordOrder) {
      if (q.type !== 'word-order') continue
      expect(q.tokens).toHaveLength(q.answer.length)
      expect([...q.tokens].sort()).toEqual([...q.answer].sort())
    }
  })

  it('grade the correct sequence true and a swapped sequence false', () => {
    for (const q of wordOrder) {
      if (q.type !== 'word-order') continue
      expect(gradeQuestion(q, [...q.answer])).toBe(true)
      const swapped = [...q.answer]
      // Swap the first pair of tokens that differ after normalization.
      const i = swapped.findIndex((t, idx) => idx + 1 < swapped.length && t.toLowerCase() !== swapped[idx + 1].toLowerCase())
      expect(i).toBeGreaterThanOrEqual(0)
      ;[swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]]
      expect(gradeQuestion(q, swapped)).toBe(false)
    }
  })
})

describe('cloze-type grading', () => {
  it('grades case-insensitively and tolerates surrounding spaces', () => {
    const cloze = quiz.find(q => q.type === 'cloze-type')
    expect(cloze).toBeDefined()
    if (!cloze || cloze.type !== 'cloze-type') return
    expect(gradeQuestion(cloze, cloze.answer.toUpperCase())).toBe(true)
    expect(gradeQuestion(cloze, `  ${cloze.answer}  `)).toBe(true)
    expect(gradeQuestion(cloze, 'not-the-answer')).toBe(false)
    expect(gradeQuestion(cloze, '')).toBe(false)
  })
})
