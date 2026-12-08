import type { Line, Story, WordEntry } from '../data/content'
import { checkCloze, makeCloze } from './cloze'

/**
 * Mixed quiz generation from a story's own content model only.
 * Pure and deterministic: all shuffling uses a PRNG seeded from the story id,
 * so buildQuiz(story) always returns the same questions for the same story.
 */

export type QuizQuestionType =
  | 'cloze-type'
  | 'cloze-choice'
  | 'vocab-recall'
  | 'translate-choice'
  | 'reading-choice'
  | 'word-order'
  | 'listening'

export const QUIZ_TYPE_LABELS: Record<QuizQuestionType, string> = {
  'cloze-type': 'أكمل الفراغ بالكتابة',
  'cloze-choice': 'أكمل الفراغ بالاختيار',
  'vocab-recall': 'استرجاع المفردات',
  'translate-choice': 'اختر الترجمة الإنجليزية',
  'reading-choice': 'اختر الترجمة العربية',
  'word-order': 'رتّب الكلمات',
  'listening': 'استماع',
}

interface Base {
  id: string
  lineIndex: number
  line: Line
}

export interface ClozeTypeQuestion extends Base {
  type: 'cloze-type'
  /** Sentence with the missing word replaced by _____. */
  text: string
  answer: string
  word?: WordEntry
}
export interface ClozeChoiceQuestion extends Base {
  type: 'cloze-choice'
  text: string
  answer: string
  options: string[]
  word?: WordEntry
}
export interface VocabRecallQuestion extends Base {
  type: 'vocab-recall'
  /** Arabic meaning shown to the learner. */
  promptAr: string
  answer: string
  options: string[]
  word: WordEntry
}
export interface TranslateChoiceQuestion extends Base {
  type: 'translate-choice'
  /** Arabic line shown to the learner. */
  promptAr: string
  answer: string
  options: string[]
}
export interface ReadingChoiceQuestion extends Base {
  type: 'reading-choice'
  /** English line shown to the learner. */
  promptEn: string
  answer: string
  options: string[]
}
export interface WordOrderQuestion extends Base {
  type: 'word-order'
  /** The line's words, deterministically shuffled. */
  tokens: string[]
  /** Correct sequence (the line's original word order). */
  answer: string[]
  sentence: string
}
export interface ListeningQuestion extends Base {
  type: 'listening'
  /** Line played via speak(); never shown before checking. */
  spoken: string
  answer: string
  options: string[]
}

export type QuizQuestion =
  | ClozeTypeQuestion
  | ClozeChoiceQuestion
  | VocabRecallQuestion
  | TranslateChoiceQuestion
  | ReadingChoiceQuestion
  | WordOrderQuestion
  | ListeningQuestion

export type QuizAnswer = string | string[]

/** Normalize a word for word-order comparison: lowercase, strip punctuation. */
export function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/[.,!?;:"()]/g, '').trim()
}

function normalizeSeq(seq: string[]): string[] {
  return seq.map(normalizeToken).filter(Boolean)
}

/** Grade one answer against a question. Pure. */
export function gradeQuestion(q: QuizQuestion, answer: QuizAnswer | undefined | null): boolean {
  if (answer == null) return false
  if (q.type === 'word-order') {
    const given = Array.isArray(answer) ? answer : answer.split(/\s+/)
    const a = normalizeSeq(given)
    const b = normalizeSeq(q.answer)
    return a.length === b.length && a.every((t, i) => t === b[i])
  }
  if (Array.isArray(answer)) return false
  if (q.type === 'cloze-type') return checkCloze(answer, q.answer)
  // Multiple-choice types: options are exact strings from the content model.
  return answer.trim() === q.answer.trim() || answer.trim().toLowerCase() === q.answer.trim().toLowerCase()
}

/* ---------------- deterministic PRNG + shuffle ---------------- */

function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** mulberry32: tiny deterministic PRNG. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Pick `count` distractors: excludes the correct value and duplicates. */
function pickDistractors(pool: readonly string[], correct: string, count: number, rng: () => number): string[] {
  const seen = new Set<string>([correct.toLowerCase()])
  const unique: string[] = []
  for (const item of pool) {
    const key = item.toLowerCase()
    if (!seen.has(key)) { seen.add(key); unique.push(item) }
  }
  return shuffled(unique, rng).slice(0, count)
}

/* ---------------- question builders (null = data cannot support it) ---------------- */

type Builder = (line: Line, lineIndex: number) => QuizQuestion | null

/**
 * Rotation of question types across (line, slot) pairs: two questions per
 * line, never the same type twice on one line. Covers all seven types.
 */
const ROTATION: QuizQuestionType[] = [
  'cloze-type', 'vocab-recall',
  'cloze-choice', 'translate-choice',
  'reading-choice', 'word-order',
  'listening', 'cloze-type',
  'vocab-recall', 'cloze-choice',
  'translate-choice', 'reading-choice',
]
const TYPE_ORDER: QuizQuestionType[] = [
  'cloze-type', 'cloze-choice', 'vocab-recall', 'translate-choice',
  'reading-choice', 'word-order', 'listening',
]

export function buildQuiz(story: Story): QuizQuestion[] {
  const rng = mulberry32(hashSeed(story.id))
  const allWords: WordEntry[] = []
  {
    const seen = new Set<string>()
    for (const w of story.lines.flatMap(l => l.words)) {
      const key = w.en.toLowerCase()
      if (!seen.has(key)) { seen.add(key); allWords.push(w) }
    }
  }
  const otherLines = (lineIndex: number) => story.lines.filter((_, i) => i !== lineIndex)

  const wordForAnswer = (line: Line, answer: string): WordEntry | undefined =>
    line.words.find(w => w.en.toLowerCase() === answer.toLowerCase())

  const builders: Record<QuizQuestionType, Builder> = {
    'cloze-type': (line, lineIndex) => {
      const c = makeCloze(line.en, line.words.map(x => x.en))
      if (!c) return null
      return { type: 'cloze-type', id: `q-${lineIndex}-cloze-type`, lineIndex, line, text: c.text, answer: c.answer, word: wordForAnswer(line, c.answer) }
    },
    'cloze-choice': (line, lineIndex) => {
      const c = makeCloze(line.en, line.words.map(x => x.en))
      if (!c) return null
      const distractors = pickDistractors(allWords.map(w => w.en), c.answer, 3, rng)
      if (distractors.length < 3) return null
      return { type: 'cloze-choice', id: `q-${lineIndex}-cloze-choice`, lineIndex, line, text: c.text, answer: c.answer, options: shuffled([c.answer, ...distractors], rng), word: wordForAnswer(line, c.answer) }
    },
    'vocab-recall': (line, lineIndex) => {
      if (line.words.length === 0) return null
      const word = line.words[lineIndex % line.words.length]
      // Exclude words sharing the same Arabic meaning — they would be
      // arguably correct answers, not honest distractors.
      const pool = allWords.filter(w => w.ar !== word.ar).map(w => w.en)
      const distractors = pickDistractors(pool, word.en, 3, rng)
      if (distractors.length < 3) return null
      return { type: 'vocab-recall', id: `q-${lineIndex}-vocab-recall`, lineIndex, line, promptAr: word.ar, answer: word.en, options: shuffled([word.en, ...distractors], rng), word }
    },
    'translate-choice': (line, lineIndex) => {
      const distractors = pickDistractors(otherLines(lineIndex).map(l => l.en), line.en, 3, rng)
      if (distractors.length < 3) return null
      return { type: 'translate-choice', id: `q-${lineIndex}-translate-choice`, lineIndex, line, promptAr: line.ar, answer: line.en, options: shuffled([line.en, ...distractors], rng) }
    },
    'reading-choice': (line, lineIndex) => {
      const distractors = pickDistractors(otherLines(lineIndex).map(l => l.ar), line.ar, 3, rng)
      if (distractors.length < 3) return null
      return { type: 'reading-choice', id: `q-${lineIndex}-reading-choice`, lineIndex, line, promptEn: line.en, answer: line.ar, options: shuffled([line.ar, ...distractors], rng) }
    },
    'word-order': (line, lineIndex) => {
      const tokens = line.en.split(/\s+/).filter(Boolean)
      if (tokens.length < 3) return null
      let order = shuffled(tokens, rng)
      // A shuffle that reproduces the sentence is not a question.
      if (normalizeSeq(order).join(' ') === normalizeSeq(tokens).join(' ') && tokens.length > 1) {
        order = [...order.slice(1), order[0]]
        if (normalizeSeq(order).join(' ') === normalizeSeq(tokens).join(' ')) order = [...tokens].reverse()
      }
      return { type: 'word-order', id: `q-${lineIndex}-word-order`, lineIndex, line, tokens: order, answer: tokens, sentence: line.en }
    },
    'listening': (line, lineIndex) => {
      const distractors = pickDistractors(otherLines(lineIndex).map(l => l.en), line.en, 2, rng)
      if (distractors.length < 2) return null
      return { type: 'listening', id: `q-${lineIndex}-listening`, lineIndex, line, spoken: line.en, answer: line.en, options: shuffled([line.en, ...distractors], rng) }
    },
  }

  const questions: QuizQuestion[] = []
  story.lines.forEach((line, lineIndex) => {
    const used = new Set<QuizQuestionType>()
    for (let slot = 0; slot < 2; slot++) {
      const preferred = ROTATION[lineIndex * 2 + slot] ?? TYPE_ORDER[(lineIndex * 2 + slot) % TYPE_ORDER.length]
      // Try the rotated type first, then any other feasible unused type.
      const candidates = [preferred, ...TYPE_ORDER.filter(t => t !== preferred)]
      for (const type of candidates) {
        if (used.has(type)) continue
        const q = builders[type](line, lineIndex)
        if (q) { questions.push(q); used.add(type); break }
      }
    }
  })
  return questions
}
