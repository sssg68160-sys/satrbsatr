import { ALL_WORDS, MINIMAL_PAIRS, STORIES, type Story, type WordEntry } from '../data/content'
import { localDay } from './store'

/**
 * Deterministic daily features (Word of the Day + Daily Challenge).
 * Everything is derived from the learner's LOCAL calendar day and the fixed
 * published content, so the same day yields the same pick on every device —
 * no server, no randomness, no fabricated content.
 */
export function hashDay(day: string): number {
  let h = 2166136261
  for (let i = 0; i < day.length; i++) { h ^= day.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h | 0)
}

/** Small deterministic PRNG (mulberry32) seeded from the day hash. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const rand = rng(seed)
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export interface WordContext { lineEn: string; lineAr: string; storyId: string; storyAr: string }
/** First story line each vocabulary word appears in (same derivation the
 *  Vocabulary page uses — a word's example IS its story line). */
const CONTEXT = new Map<string, WordContext>()
for (const s of STORIES) for (const l of s.lines) for (const w of l.words) {
  const k = w.en.toLowerCase()
  if (!CONTEXT.has(k)) CONTEXT.set(k, { lineEn: l.en, lineAr: l.ar, storyId: s.id, storyAr: s.titleAr })
}
export const wordContext = (en: string): WordContext | null => CONTEXT.get(en.toLowerCase()) ?? null

export interface WordOfDay { word: WordEntry; context: WordContext | null }
export function wordOfDay(day: string = localDay()): WordOfDay {
  const word = ALL_WORDS[hashDay(day) % ALL_WORDS.length]
  return { word, context: wordContext(word.en) }
}

export type ChallengeType = 'order' | 'cloze' | 'translate' | 'listen'
export const CHALLENGE_TYPES: ChallengeType[] = ['order', 'cloze', 'translate', 'listen']
export const CHALLENGE_TYPE_LABELS: Record<ChallengeType, string> = {
  order: 'رتّب كلمات الجملة', cloze: 'أكمل الكلمة الناقصة', translate: 'اختر الترجمة الصحيحة', listen: 'ميّز ما تسمعه',
}
/** XP for the first successful completion of a day's challenge (auditable via withXp, once per day). */
export const CHALLENGE_XP = 10

export interface DailyChallenge {
  type: ChallengeType
  story: Story
  lineIdx: number
  lineEn: string
  lineAr: string
  /** order: the line's words, deterministically shuffled. */
  tokens?: string[]
  /** cloze/translate: the target word. */
  word?: WordEntry
  /** translate: Arabic options (correct + 2 distractors), deterministically shuffled. */
  options?: string[]
  /** listen: minimal-pair index and which side is spoken. */
  pairIdx?: number
  pairTarget?: 'a' | 'b'
}

export function dailyChallenge(day: string = localDay()): DailyChallenge {
  const h = hashDay(day)
  const type = CHALLENGE_TYPES[h % CHALLENGE_TYPES.length]
  const story = STORIES[(h >> 2) % STORIES.length]
  const lineIdx = (h >> 4) % story.lines.length
  const line = story.lines[lineIdx]
  const base: DailyChallenge = { type, story, lineIdx, lineEn: line.en, lineAr: line.ar }
  if (type === 'order') {
    let tokens = seededShuffle(line.en.replace(/[.!?]/g, '').split(/\s+/).filter(Boolean), h)
    if (tokens.join(' ') === line.en.replace(/[.!?]/g, '')) tokens = [...tokens.slice(1), tokens[0]]
    return { ...base, tokens }
  }
  if (type === 'listen') {
    const pairIdx = (h >> 5) % MINIMAL_PAIRS.length
    return { ...base, pairIdx, pairTarget: (h >> 6) % 2 === 0 ? 'a' : 'b' }
  }
  const word = line.words[(h >> 3) % line.words.length]
  if (type === 'cloze') {
    // The blanked word must appear verbatim in the line (a lemma whose line
    // form is inflected cannot be blanked) — otherwise fall back to a
    // translation question on another word of the same line.
    const appears = (w: WordEntry) => new RegExp(`\\b${w.en.replace(/[.*+?^${'{}'}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(line.en)
    if (appears(word)) return { ...base, word }
    const alt = line.words.find(appears)
    if (alt) return { ...base, word: alt }
    const others = seededShuffle(ALL_WORDS.filter(w => w.en.toLowerCase() !== word.en.toLowerCase()), h).slice(0, 2)
    return { ...base, type: 'translate', word, options: seededShuffle([word.ar, ...others.map(w => w.ar)], h >> 1) }
  }
  // translate: correct meaning + two deterministic distractors from the corpus
  const others = seededShuffle(ALL_WORDS.filter(w => w.en.toLowerCase() !== word.en.toLowerCase()), h).slice(0, 2)
  const options = seededShuffle([word.ar, ...others.map(w => w.ar)], h >> 1)
  return { ...base, word, options }
}

/** Onboarding level answer -> the app's CEFR-ish level scale. */
export function preferenceLevel(answer?: string): 'A1' | 'A2' | 'B1' | null {
  switch (answer) {
    case 'zero': case 'beginner': return 'A1'
    case 'intermediate': return 'A2'
    case 'advanced': return 'B1'
    default: return null
  }
}

/* ——— Onboarding catalogues (single source for the flow + recommendations) ——— */
export interface Opt { value: string; label: string }
export const LEVEL_OPTIONS: Opt[] = [
  { value: 'zero', label: 'مبتدئ تمامًا — أبدأ من الصفر' },
  { value: 'beginner', label: 'مبتدئ — أعرف كلمات وجملًا بسيطة' },
  { value: 'intermediate', label: 'متوسط — أستطيع إجراء محادثات بسيطة' },
  { value: 'advanced', label: 'متقدم — أريد إتقانًا ودقة أعلى' },
  { value: 'unknown', label: 'لا أعرف مستواي' },
]
export const GOAL_OPTIONS: Opt[] = [
  { value: 'study', label: 'الدراسة والتعليم' },
  { value: 'work', label: 'العمل والتطور المهني' },
  { value: 'travel', label: 'السفر والسياحة' },
  { value: 'conversation', label: 'المحادثة والتواصل' },
  { value: 'self', label: 'تطوير الذات عمومًا' },
  { value: 'other', label: 'أسباب أخرى' },
]
export const SKILL_OPTIONS: Opt[] = [
  { value: 'vocabulary', label: 'المفردات' },
  { value: 'writing', label: 'الكتابة' },
  { value: 'listening', label: 'الاستماع' },
  { value: 'reading', label: 'القراءة' },
  { value: 'speaking', label: 'النطق والمحادثة' },
  { value: 'grammar', label: 'القواعد' },
]
export const MINUTE_OPTIONS = [5, 10, 15, 20]
export const SOURCE_OPTIONS: Opt[] = [
  { value: 'social', label: 'وسائل التواصل الاجتماعي' },
  { value: 'search', label: 'محركات البحث' },
  { value: 'friend', label: 'صديق أو أحد أفراد العائلة' },
  { value: 'university', label: 'الجامعة أو المدرسة' },
  { value: 'institution', label: 'مؤسسة تعليمية' },
  { value: 'other', label: 'أخرى' },
  { value: 'na', label: 'أفضّل عدم الإجابة' },
]
export const labelOf = (opts: Opt[], v?: string) => opts.find(o => o.value === v)?.label
/** Where a chosen skill is best practised in the existing app. */
export const SKILL_ROUTES: Record<string, { to: string; cta: string }> = {
  vocabulary: { to: '/vocabulary', cta: 'افتح كلماتي' },
  writing: { to: '/stories', cta: 'تدرّب بالكتابة في القصص' },
  listening: { to: '/pronunciation', cta: 'درّب سمعك في ركن النطق' },
  reading: { to: '/stories', cta: 'اقرأ قصة بمستواك' },
  speaking: { to: '/pronunciation', cta: 'تدرّب في ركن النطق' },
  grammar: { to: '/stories', cta: 'لاحظ القواعد داخل السطور' },
}
