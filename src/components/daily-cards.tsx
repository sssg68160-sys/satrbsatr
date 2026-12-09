import { Link } from 'react-router-dom'
import { localDay, speak, useProgress } from '../lib/store'
import { newSrs } from '../lib/srs'
import { CHALLENGE_TYPE_LABELS, dailyChallenge, labelOf, GOAL_OPTIONS, SKILL_OPTIONS, SKILL_ROUTES, wordOfDay } from '../lib/daily'
import { Button } from './ui/button'
import { IconSun, IconTarget } from './art'

/** Word of the Day — a deterministic daily pick from the real 215-word corpus. */
export function WordOfDayCard() {
  const { progress, update } = useProgress()
  const { word, context } = wordOfDay()
  const key = word.en.toLowerCase()
  const isSaved = Boolean(progress.saved[key])
  return (
    <section className="cat-amber cat-card rounded-2xl p-5 sm:p-6" aria-label="كلمة اليوم">
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--amber)' }}><IconSun /> كلمة اليوم</p>
        <span className="text-xs font-medium text-zinc-500">{new Date().toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="en text-3xl font-extrabold text-zinc-900" dir="ltr">{word.en}</span>
        <span className="en text-sm text-zinc-500" dir="ltr">{word.ipa}</span>
        <span className="cat-chip rounded-full px-2 py-0.5 text-xs font-semibold">{word.pos}</span>
      </div>
      <p className="mt-2 text-lg font-semibold text-zinc-800">{word.ar}</p>
      {context && (
        <div className="mt-3 rounded-xl bg-white/70 p-3.5">
          <p className="en text-left leading-7 text-zinc-800" dir="ltr">{context.lineEn}</p>
          <p className="mt-1 leading-7 text-zinc-500">{context.lineAr} <span className="text-zinc-400">· من قصة «{context.storyAr}»</span></p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => speak(word.en, 0.9)}>استمع للنطق</Button>
        <Button variant={isSaved ? 'secondary' : 'default'} disabled={isSaved}
          onClick={() => update(p => ({ ...p, saved: { ...p.saved, [key]: { ...word, source: context?.lineEn ?? '', srs: p.saved[key]?.srs ?? newSrs() } } }))}>
          {isSaved ? 'محفوظة في كلماتي ✓' : 'أضفها إلى كلماتي'}
        </Button>
        {context && <Link to={`/practice/${context.storyId}`} className="inline-flex items-center px-2 text-sm font-semibold text-zinc-700 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">افتحها في قصتها</Link>}
      </div>
    </section>
  )
}

/** Daily Challenge teaser card — the full interaction lives on /challenge. */
export function DailyChallengeCard() {
  const { progress } = useProgress()
  const today = localDay()
  const c = dailyChallenge(today)
  const done = Boolean(progress.dailyDone[today])
  const teaser = c.type === 'listen' ? 'زوج أصوات متشابهة — ميّز ما تسمعه' : c.type === 'translate' ? `كلمة من قصة «${c.story.titleAr}»` : `جملة من قصة «${c.story.titleAr}»`
  return (
    <section className="cat-rose cat-card rounded-2xl p-5 sm:p-6" aria-label="تحدي اليوم">
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--rose)' }}><IconTarget /> تحدي اليوم</p>
        <span className="cat-chip rounded-full px-2 py-0.5 text-xs font-semibold" dir="ltr">+10 XP</span>
      </div>
      <h3 className="mt-3 text-xl font-bold text-zinc-900">{CHALLENGE_TYPE_LABELS[c.type]}</h3>
      <p className="mt-1.5 leading-7 text-zinc-600">{teaser}</p>
      {done
        ? <p className="pop-success mt-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-sm font-semibold text-green-700">أنجزت تحدي اليوم ✓ <Link to="/challenge" className="font-semibold text-zinc-700 underline decoration-zinc-300 underline-offset-4">تدرّب مجددًا</Link></p>
        : <Link to="/challenge"><Button className="mt-4">ابدأ التحدي</Button></Link>}
    </section>
  )
}

/** Preference-based next step (onboarding answers), or an invitation to personalize. */
export function RecommendationCard() {
  const { progress } = useProgress()
  const prefs = progress.preferences
  if (!prefs || prefs.skipped && !prefs.goal && !prefs.skills?.length) {
    return (
      <section className="cat-sky cat-card rounded-2xl p-5 sm:p-6" aria-label="خصّص تجربتك">
        <h3 className="text-xl font-bold text-zinc-900">خصّص تجربة تعلّمك</h3>
        <p className="mt-1.5 leading-7 text-zinc-600">أجب عن خمسة أسئلة قصيرة لنقترح عليك المستوى والهدف اليومي والمهارة الأنسب — يمكنك تخطّيها كلها.</p>
        <Link to="/onboarding"><Button className="mt-4">ابدأ التخصيص</Button></Link>
      </section>
    )
  }
  const skill = prefs.skills?.[0]
  const route = skill ? SKILL_ROUTES[skill] : undefined
  return (
    <section className="cat-sky cat-card rounded-2xl p-5 sm:p-6" aria-label="خطوتك التالية المقترحة">
      <p className="text-sm font-bold" style={{ color: 'var(--sky)' }}>خطوتك التالية — بناءً على إجاباتك</p>
      <h3 className="mt-2 text-xl font-bold leading-9 text-zinc-900">
        {labelOf(GOAL_OPTIONS, prefs.goal) ?? 'تعلّم الإنجليزية'} · تركّز على {labelOf(SKILL_OPTIONS, skill) ?? 'بناء أساس متين'}
      </h3>
      <p className="mt-1.5 leading-7 text-zinc-600">
        مستواك المضبوط: <span className="en font-bold" dir="ltr">{progress.level}</span> · هدفك اليومي: {progress.goal} سطرًا (نحو {prefs.minutesPerDay ?? progress.goal} دقيقة).
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {route && <Link to={route.to}><Button>{route.cta}</Button></Link>}
        <Link to="/onboarding" className="inline-flex items-center px-2 text-sm font-semibold text-zinc-600 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">عدّل تفضيلاتك</Link>
      </div>
    </section>
  )
}
