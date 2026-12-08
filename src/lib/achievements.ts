import type { Progress } from './store'

/**
 * Achievements are DERIVED from verifiable learning records (counters and
 * history that the app actually stores) — never granted by time spent on a
 * page or by self-report. The same pure evaluation drives the on-screen list
 * and the rows written to the cloud `achievements` table during sync (whose
 * unique (user_id, code) constraint makes the write idempotent).
 */
export interface AchievementDef {
  code: string
  labelAr: string
  hintAr: string
  earned: (p: Progress) => boolean
}

/** Longest run of consecutive calendar days present in the activity history. */
export function longestStreak(p: Progress): number {
  const days = [...new Set(p.history.map(h => h.day))].sort()
  let best = 0, run = 0
  let prev: string | null = null
  for (const day of days) {
    if (prev) {
      const d = new Date(`${prev}T12:00:00`)
      d.setDate(d.getDate() + 1)
      const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0')
      run = `${y}-${m}-${dd}` === day ? run + 1 : 1
    } else run = 1
    best = Math.max(best, run)
    prev = day
  }
  return best
}

const storiesDone = (p: Progress) => Object.values(p.completed).filter(Boolean).length
const linesDone = (p: Progress) => Object.values(p.completedLines).reduce((s, a) => s + a.length, 0)

export const ACHIEVEMENTS: AchievementDef[] = [
  { code: 'first-line', labelAr: 'أول سطر متقن', hintAr: 'أكمل سطرك الأول بشكل صحيح', earned: p => p.linesTyped >= 1 },
  { code: 'lines-50', labelAr: 'خمسون سطرًا', hintAr: 'أكمل 50 سطرًا بشكل صحيح', earned: p => p.linesTyped >= 50 },
  { code: 'lines-200', labelAr: 'مئتا سطر', hintAr: 'أكمل 200 سطر بشكل صحيح', earned: p => p.linesTyped >= 200 },
  { code: 'first-story', labelAr: 'أول قصة كاملة', hintAr: 'أكمل كل سطور قصة واحدة', earned: p => storiesDone(p) >= 1 },
  { code: 'stories-6', labelAr: 'نصف المكتبة', hintAr: 'أكمل 6 قصص وحوارات', earned: p => storiesDone(p) >= 6 },
  { code: 'stories-12', labelAr: 'المكتبة كاملة', hintAr: 'أكمل كل القصص والحوارات الـ12', earned: p => storiesDone(p) >= 12 },
  { code: 'streak-3', labelAr: 'ثلاثة أيام متتالية', hintAr: 'تدرّب في 3 أيام متتالية', earned: p => longestStreak(p) >= 3 },
  { code: 'streak-7', labelAr: 'أسبوع كامل', hintAr: 'تدرّب في 7 أيام متتالية', earned: p => longestStreak(p) >= 7 },
  { code: 'words-10', labelAr: 'عشر كلمات محفوظة', hintAr: 'احفظ 10 كلمات في قائمتك', earned: p => Object.keys(p.saved).length >= 10 },
  { code: 'words-50', labelAr: 'خمسون كلمة محفوظة', hintAr: 'احفظ 50 كلمة في قائمتك', earned: p => Object.keys(p.saved).length >= 50 },
  { code: 'reviews-25', labelAr: 'مراجعة جادة', hintAr: 'أكمل 25 مراجعة متباعدة بتقييم فعلي', earned: p => p.reviewsDone >= 25 },
  { code: 'lines-all-stories', labelAr: 'سطور موثّقة', hintAr: 'سجّل إكمال 30 سطرًا على مستوى السطر', earned: p => linesDone(p) >= 30 },
]

export function evaluateAchievements(p: Progress): { def: AchievementDef; earned: boolean }[] {
  return ACHIEVEMENTS.map(def => ({ def, earned: def.earned(p) }))
}

export function earnedCodes(p: Progress): string[] {
  return ACHIEVEMENTS.filter(d => d.earned(p)).map(d => d.code)
}
