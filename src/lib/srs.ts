export type Grade = 'again' | 'hard' | 'good'
export interface SrsState { intervalDays: number; ease: number; reps: number; dueAt: number }

/** Spaced repetition scheduling (SM-2 inspired, simplified and deterministic). */
export function schedule(prev: SrsState, grade: Grade, now = Date.now()): SrsState {
  if (grade === 'again') {
    return { intervalDays: 0, ease: Math.max(1.3, prev.ease - 0.2), reps: 0, dueAt: now + 10 * 60 * 1000 }
  }
  const reps = prev.reps + 1
  let intervalDays: number
  if (reps === 1) intervalDays = grade === 'hard' ? 1 : 1
  else if (reps === 2) intervalDays = grade === 'hard' ? 3 : 6
  else intervalDays = Math.round(prev.intervalDays * (grade === 'hard' ? 1.2 : prev.ease))
  const ease = Math.min(2.8, Math.max(1.3, prev.ease + (grade === 'good' ? 0.05 : -0.1)))
  return { intervalDays, ease, reps, dueAt: now + intervalDays * 86400000 }
}
export const newSrs = (): SrsState => ({ intervalDays: 0, ease: 2.5, reps: 0, dueAt: Date.now() })
