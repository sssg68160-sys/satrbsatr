import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { SectionHead } from '../components/editorial'
import { useProgress, WELCOMED_KEY, type Preferences } from '../lib/store'
import { GOAL_OPTIONS, LEVEL_OPTIONS, MINUTE_OPTIONS, SKILL_OPTIONS, SOURCE_OPTIONS, labelOf, preferenceLevel } from '../lib/daily'

interface Answers { level?: string; goal?: string; skills: string[]; minutes?: number; source?: string }

const STEP_TITLES = [
  { title: 'ما مستواك الحالي في الإنجليزية؟', sub: 'يساعدنا على اقتراح نقطة البداية المناسبة من المكتبة.' },
  { title: 'لماذا تريد تعلّم الإنجليزية؟', sub: 'هدفك يوجّه التوصيات التي تراها في لوحتك.' },
  { title: 'ما المهارات التي تريد تطويرها؟', sub: 'يمكنك اختيار أكثر من مهارة.' },
  { title: 'كم دقيقة تستطيع أن تتعلم يوميًا؟', sub: 'سنحوّلها إلى هدف سطور يومي واقعي — سطر واحد يستغرق نحو دقيقة.' },
  { title: 'كيف سمعت عن «سطر بسطر»؟', sub: 'إجابة اختيارية تمامًا، ولا تُرسل إلى أي جهة خارجية.' },
]

function OptionCard({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`rounded-2xl border p-4 text-start text-base font-medium transition-all active:scale-[.99] ${selected ? 'border-teal-600 bg-teal-50 text-teal-950 shadow-sm' : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'}`}>
      <span className="flex items-center justify-between gap-3">
        <span>{children}</span>
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] ${selected ? 'border-teal-600 bg-teal-600 text-white' : 'border-zinc-300 text-transparent'}`}>✓</span>
      </span>
    </button>
  )
}

/**
 * Five optional questions. Answers persist in the local progress object
 * (preferences), the level answer also writes through to `progress.level`
 * and the minutes answer to the daily line goal — so the answers steer the
 * Stories default filter, the Dashboard goal and its recommendation card.
 */
export default function Onboarding() {
  const { progress, update } = useProgress()
  const nav = useNavigate()
  const prev = progress.preferences
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({
    level: prev?.level, goal: prev?.goal, skills: prev?.skills ?? [], minutes: prev?.minutesPerDay, source: prev?.source,
  })
  const touchX = useRef<number | null>(null)
  const last = step === STEP_TITLES.length - 1

  const finish = (a: Answers, skippedAll: boolean) => {
    const prefs: Preferences = {
      level: a.level, goal: a.goal, skills: a.skills, minutesPerDay: a.minutes, source: a.source,
      doneAt: Date.now(), skipped: skippedAll || undefined,
    }
    update(p => {
      const next = { ...p, preferences: prefs }
      const lv = preferenceLevel(a.level)
      if (lv) next.level = lv
      if (a.minutes) next.goal = a.minutes
      return next
    })
    try { localStorage.setItem(WELCOMED_KEY, '1') } catch { /* ignore */ }
    nav('/stories')
  }
  const next = () => { if (last) finish(answers, false); else setStep(s => s + 1) }
  const skipStep = () => {
    const cleared = { ...answers }
    if (step === 0) cleared.level = undefined
    if (step === 1) cleared.goal = undefined
    if (step === 2) cleared.skills = []
    if (step === 3) cleared.minutes = undefined
    if (step === 4) cleared.source = undefined
    setAnswers(cleared)
    if (last) finish(cleared, false); else setStep(s => s + 1)
  }
  const back = () => setStep(s => Math.max(0, s - 1))

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6"
      onTouchStart={e => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={e => {
        if (touchX.current === null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        touchX.current = null
        if (dx < -60) next(); else if (dx > 60) back()
      }}>
      <div className="flex items-start justify-between gap-4">
        <SectionHead eyebrow="Personalize" title="لنخصّص تجربتك" lead="خمسة أسئلة قصيرة — كلها اختيارية، ويمكنك التخطي في أي وقت." />
        <button onClick={() => finish(answers, true)} className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900">تخطي الكل</button>
      </div>

      <div className="mt-8" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEP_TITLES.length} aria-label={`الخطوة ${step + 1} من ${STEP_TITLES.length}`}>
        <div className="flex items-center justify-between text-sm font-medium text-zinc-500">
          <span>الخطوة {step + 1} من {STEP_TITLES.length}</span>
          <span>{labelOf(LEVEL_OPTIONS, answers.level) ?? ''}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full rounded-full bg-teal-600 transition-all duration-500" style={{ width: `${((step + 1) / STEP_TITLES.length) * 100}%` }} />
        </div>
      </div>

      <div key={step} className="step-in mt-8">
        <h2 className="text-2xl font-bold text-zinc-900">{STEP_TITLES[step].title}</h2>
        <p className="mt-1.5 leading-7 text-zinc-500">{STEP_TITLES[step].sub}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {step === 0 && LEVEL_OPTIONS.map(o => <OptionCard key={o.value} selected={answers.level === o.value} onClick={() => setAnswers(a => ({ ...a, level: o.value }))}>{o.label}</OptionCard>)}
          {step === 1 && GOAL_OPTIONS.map(o => <OptionCard key={o.value} selected={answers.goal === o.value} onClick={() => setAnswers(a => ({ ...a, goal: o.value }))}>{o.label}</OptionCard>)}
          {step === 2 && SKILL_OPTIONS.map(o => (
            <OptionCard key={o.value} selected={answers.skills.includes(o.value)}
              onClick={() => setAnswers(a => ({ ...a, skills: a.skills.includes(o.value) ? a.skills.filter(s => s !== o.value) : [...a.skills, o.value] }))}>{o.label}</OptionCard>
          ))}
          {step === 3 && MINUTE_OPTIONS.map(m => (
            <OptionCard key={m} selected={answers.minutes === m} onClick={() => setAnswers(a => ({ ...a, minutes: m }))}>
              <span className="en text-xl font-extrabold" dir="ltr">{m}</span> دقيقة يوميًا
            </OptionCard>
          ))}
          {step === 4 && SOURCE_OPTIONS.map(o => <OptionCard key={o.value} selected={answers.source === o.value} onClick={() => setAnswers(a => ({ ...a, source: o.value }))}>{o.label}</OptionCard>)}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={back} disabled={step === 0}>السابق</Button>
        <button onClick={skipStep} className="text-sm font-semibold text-zinc-500 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900 hover:decoration-zinc-900">تخطي هذه الخطوة</button>
        <Button onClick={next} className="px-7 py-2.5">{last ? 'إنهاء والبدء' : 'التالي'}</Button>
      </div>
    </div>
  )
}
