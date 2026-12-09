import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { STORIES } from '../data/content'
import { localDay, useProgress } from '../lib/store'
import { accuracy, wpm } from '../lib/calc'
import { Button } from '../components/ui/button'
import { DailyChallengeCard, RecommendationCard, WordOfDayCard } from '../components/daily-cards'
import { Reveal } from '../components/shared'
import { SectionHead } from '../components/editorial'
import { estimatedLevel } from './Stories'

const LEVELS = ['A1', 'A2', 'B1'] as const

function GoalRing({ done, goal }: { done: number; goal: number }) {
  const pct = Math.min(1, goal > 0 ? done / goal : 0)
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="relative h-32 w-32 shrink-0" role="img" aria-label={`هدف اليوم: ${done} من ${goal} سطرًا`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#f4f4f5" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="#0f766e" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="en text-2xl font-extrabold text-zinc-900" dir="ltr">{done}/{goal}</span>
        <span className="text-xs font-medium text-zinc-500">سطرًا اليوم</span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { progress, update } = useProgress()
  const due = Object.values(progress.saved).filter(s => s.srs.dueAt <= Date.now()).length
  const savedCount = Object.keys(progress.saved).length
  const level = estimatedLevel(progress)

  const resumeStory = STORIES.find(s => !progress.completed[s.id] && (progress.resume[s.id] ?? 0) > 0)
  const next = resumeStory ?? STORIES.find(s => !progress.completed[s.id]) ?? STORIES[0]
  const nextLine = (progress.resume[next.id] ?? 0) + 1
  const allDone = STORIES.every(s => progress.completed[s.id])

  // Weekly activity uses the exact counted-line totals recorded per local
  // day — never derived from XP (XP also comes from quizzes, reviews and
  // bonuses, and line XP is accuracy-scaled). Days recorded before exact
  // line tracking existed have no line count and render without a number.
  const week = useMemo(() => {
    const days: { label: string; lines: number | null; today: boolean }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = localDay(d)
      const entry = progress.history.find(h => h.day === key)
      days.push({ label: d.toLocaleDateString('ar', { weekday: 'short' }), lines: entry?.lines ?? null, today: i === 0 })
    }
    return days
  }, [progress.history])
  const weekMax = Math.max(1, ...week.map(d => d.lines ?? 0))

  const stats = [
    { label: 'سطور أتقنت كتابتها', value: progress.linesTyped },
    { label: 'دقّتك الكلية', value: `${accuracy(progress.correctChars, progress.totalChars)}%` },
    { label: 'سرعتك (كلمة/دقيقة)', value: wpm(progress.correctChars, progress.elapsedMs) },
    { label: 'كلمات مستحقة للمراجعة', value: due },
    { label: 'كلمات محفوظة', value: savedCount },
    { label: 'أيام متتالية', value: progress.streak },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <SectionHead eyebrow="Your journey" title="لوحة تعلّمي" lead="رحلتك تُقاس بما أتقنته فعلًا: سطور كتبتها بدقة، وكلمات راجعتها في موعدها — لا بمجرد فتح الدروس." />

      <Reveal>
        <div className="mt-10 grid gap-10 border-y border-zinc-200 py-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="eyebrow" dir="ltr">{allDone ? 'Library complete' : resumeStory ? 'Continue — تابع من حيث وقفت' : 'Up next — درسك التالي'}</p>
            {allDone
              ? <>
                  <h2 className="display-ar mt-3 text-3xl sm:text-4xl">أكملت المكتبة كلها</h2>
                  <p className="mt-3 max-w-xl leading-8 text-zinc-500">أعد تدريب أي قصة لتثبيت ما تعلمته، وركّز على مراجعة كلماتك في مواعيدها.</p>
                </>
              : <>
                  <h2 className="en mt-3 text-left text-3xl font-bold text-zinc-900 sm:text-4xl" dir="ltr">{next.titleEn}</h2>
                  <p className="mt-2 text-lg font-medium text-zinc-600">{next.titleAr} · مستوى {next.level} · {next.lines.length} سطرًا</p>
                  <p className="mt-2 text-zinc-500">{resumeStory ? `توقفت عند السطر ${nextLine} من ${next.lines.length}.` : 'قصة جديدة لم تبدأها بعد.'}</p>
                </>}
            <div className="mt-5 flex flex-wrap gap-3">
              {!allDone && <Link to={`/practice/${next.id}`}><Button className="px-6 py-3">{resumeStory ? `تابع من السطر ${nextLine}` : 'ابدأ القصة'}</Button></Link>}
              {due > 0 && <Link to="/review"><Button variant="outline" className="px-6 py-3">راجع {due} كلمة مستحقة</Button></Link>}
              {allDone && <Link to="/stories"><Button className="px-6 py-3">تصفح المكتبة</Button></Link>}
            </div>
            {due > 0 && <p className="mt-4 text-sm leading-7 text-zinc-500">لديك {due} كلمة مستحقة للمراجعة الآن — مراجعتها في وقتها تثبّتها أكثر من أي نشاط آخر.</p>}
          </div>
          <div className="flex items-center gap-6">
            <GoalRing done={progress.doneToday} goal={progress.goal} />
            <div>
              <p className="font-semibold text-zinc-900">هدفك اليومي</p>
              <p className="mt-1 text-sm leading-6 text-zinc-500">خطوات صغيرة ثابتة كل يوم<br />خير من ساعة متقطعة مرة في الأسبوع.</p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-800 ring-1 ring-amber-200">رصيد خبرتك: <span className="en" dir="ltr">{progress.xp} XP</span></p>
              <div className="mt-3 flex gap-2" role="group" aria-label="تغيير الهدف اليومي">
                {[10, 20, 40].map(g => <Button key={g} variant={progress.goal === g ? 'default' : 'outline'} onClick={() => update(p => ({ ...p, goal: g }))}>{g}</Button>)}
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal>
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 border-b border-zinc-200 pb-10 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map(s => (
            <div key={s.label}>
              <dd className="en text-3xl font-extrabold text-zinc-900 sm:text-4xl" dir="ltr">{s.value}</dd>
              <dt className="mt-1.5 text-sm font-medium text-zinc-500">{s.label}</dt>
            </div>
          ))}
        </dl>
      </Reveal>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <Reveal><DailyChallengeCard /></Reveal>
        <Reveal delay={80}><WordOfDayCard /></Reveal>
      </div>
      <Reveal><div className="mt-4"><RecommendationCard /></div></Reveal>

      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        <Reveal>
          <section aria-label="نشاط الأسبوع">
            <h2 className="text-xl font-bold text-zinc-900">أسبوعك بالأرقام</h2>
            <p className="mt-1 text-sm text-zinc-500">عدد السطور التي كتبتها في كل يوم من آخر سبعة أيام.</p>
            <div className="mt-6 flex h-36 items-end gap-2 sm:gap-3" dir="ltr">
              {week.map((d, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <span className="en text-xs font-bold text-zinc-900">{d.lines ? d.lines : ''}</span>
                  <div className="flex h-24 w-full items-end rounded-md bg-zinc-50">
                    <div className={`week-bar w-full rounded-md ${d.today ? 'bg-teal-700' : 'bg-zinc-900'}`} style={{ height: `${Math.max(4, ((d.lines ?? 0) / weekMax) * 100)}%` }} />
                  </div>
                  <span className={`text-xs ${d.today ? 'font-bold text-teal-800' : 'font-medium text-zinc-500'}`}>{d.label}</span>
                </div>
              ))}
            </div>
          </section>
        </Reveal>
        <Reveal delay={80}>
          <section aria-label="تقدم المستوى">
            <h2 className="text-xl font-bold text-zinc-900">مستواك التقديري: <span className="en" dir="ltr">{level}</span></h2>
            <p className="mt-1 text-sm leading-6 text-zinc-500">تقدير داخلي من الموقع — يُحسب من القصص التي أكملتها فعلًا في كل مستوى، وليس شهادة CEFR رسمية.</p>
            <div className="mt-5 space-y-4">
              {LEVELS.map(lv => {
                const total = STORIES.filter(s => s.level === lv).length
                const doneN = STORIES.filter(s => s.level === lv && progress.completed[s.id]).length
                return (
                  <div key={lv} className="flex items-center gap-4">
                    <span className="en w-8 font-extrabold text-zinc-900" dir="ltr">{lv}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={Math.round((doneN / total) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`إكمال مستوى ${lv}`}>
                      <div className={`h-full transition-all duration-500 ${lv === level ? 'bg-teal-700' : 'bg-zinc-900'}`} style={{ width: `${(doneN / total) * 100}%` }} />
                    </div>
                    <span className="text-sm font-medium text-zinc-500">{doneN} من {total} قصص</span>
                  </div>
                )
              })}
            </div>
            <p className="mt-5 text-sm leading-7 text-zinc-500">
              {level === 'B1'
                ? 'أكملت قصة من مستوى B1 على الأقل. ثبّت مستواك بإكمال بقية قصص B1 ومراجعة كلماتك.'
                : `للوصول إلى المستوى التالي أكمل قصص مستوى ${level} كلها وتدرّب على قصص المستوى الأعلى — الإكمال الفعلي هو ما يرفع تقديرك.`}
            </p>
          </section>
        </Reveal>
      </div>
    </div>
  )
}
