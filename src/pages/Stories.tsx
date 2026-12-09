import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { STORIES, type Story } from '../data/content'
import { useProgress, type Progress } from '../lib/store'
import { preferenceLevel } from '../lib/daily'
import { Badge } from '../components/ui/badge'
import { Input } from '../components/ui/input'
import { Progress as ProgressBar } from '../components/ui/progress'
import { Reveal } from '../components/shared'
import { SectionHead } from '../components/editorial'

type Level = 'all' | 'A1' | 'A2' | 'B1'
type Kind = 'all' | 'story' | 'dialogue'
const LEVELS: Story['level'][] = ['A1', 'A2', 'B1']

function storyPct(p: Progress, s: Story) {
  if (p.completed[s.id]) return 100
  return Math.round(((p.resume[s.id] ?? 0) / s.lines.length) * 100)
}
function storyStatus(p: Progress, s: Story): { label: string; cls: string } {
  if (p.completed[s.id]) return { label: 'مكتملة', cls: 'bg-green-50 text-green-700' }
  if ((p.resume[s.id] ?? 0) > 0) return { label: 'قيد التعلّم', cls: 'bg-teal-50 text-teal-800' }
  return { label: 'جديدة', cls: 'bg-zinc-100 text-zinc-600' }
}
/** Estimated level: highest CEFR band with at least one completed story, else A1. */
export function estimatedLevel(p: Progress): Story['level'] {
  for (const lv of [...LEVELS].reverse()) {
    if (STORIES.some(s => s.level === lv && p.completed[s.id])) return lv
  }
  return 'A1'
}

function Chips<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-sm font-medium text-zinc-500">{label}:</span>
      {options.map(o => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${value === o.value ? 'bg-teal-700 text-white' : 'bg-white text-zinc-600 ring-1 ring-inset ring-zinc-300 hover:text-zinc-900'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function Stories() {
  const { progress } = useProgress()
  // Onboarding answer steers the starting filter (still freely changeable).
  const [level, setLevel] = useState<Level>(() => preferenceLevel(progress.preferences?.level) ?? 'all')
  const [kind, setKind] = useState<Kind>('all')
  const [q, setQ] = useState('')

  const recommended = useMemo(() => {
    const lv = estimatedLevel(progress)
    return STORIES.find(s => s.level === lv && !progress.completed[s.id])
      ?? STORIES.find(s => !progress.completed[s.id])
  }, [progress])

  const list = STORIES.filter(s =>
    (level === 'all' || s.level === level) &&
    (kind === 'all' || s.kind === kind) &&
    (q.trim() === '' || s.titleEn.toLowerCase().includes(q.toLowerCase()) || s.titleAr.includes(q) || (s.situation ?? '').includes(q)))

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <SectionHead eyebrow="The library" title="المكتبة" lead="قصص أصلية وحوارات من مواقف الحياة — كلها مكتوبة لهذا الموقع ومدرّجة حسب مستواها. حالتك وشريط تقدمك محفوظان من جلستك السابقة." />

      {recommended && (
        <Reveal>
          <div className="mt-10 border-y-2 border-zinc-900 py-6">
            <p className="eyebrow" dir="ltr">Next for you — تاليك المقترح</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="en text-left text-2xl font-bold text-zinc-900 sm:text-3xl" dir="ltr">{recommended.titleEn}</h2>
                <p className="mt-1 text-lg font-medium text-zinc-600">{recommended.titleAr} · مستوى {recommended.level} · {recommended.lines.length} سطرًا · نحو {recommended.minutes} دقائق</p>
              </div>
              <Link to={`/practice/${recommended.id}`} className="rounded-lg bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700">
                {(progress.resume[recommended.id] ?? 0) > 0 ? `متابعة من السطر ${(progress.resume[recommended.id] ?? 0) + 1}` : 'ابدأ هذه القصة'}
              </Link>
            </div>
          </div>
        </Reveal>
      )}

      <div className="mt-10 flex flex-col gap-4">
        <Input value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث بعنوان إنجليزي أو عربي أو موقف (مطار، مطعم…)" className="max-w-md" aria-label="بحث في المكتبة" />
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Chips value={level} onChange={setLevel} label="المستوى" options={[
            { value: 'all', label: 'الكل' }, { value: 'A1', label: 'A1' }, { value: 'A2', label: 'A2' }, { value: 'B1', label: 'B1' },
          ]} />
          <Chips value={kind} onChange={setKind} label="النوع" options={[
            { value: 'all', label: 'الكل' }, { value: 'story', label: 'قصص' }, { value: 'dialogue', label: 'حوارات' },
          ]} />
        </div>
      </div>

      <div className="mt-6 border-t border-zinc-200">
        {list.map((s, i) => {
          const pct = storyPct(progress, s)
          const st = storyStatus(progress, s)
          return (
            <Reveal key={s.id} delay={Math.min(i, 5) * 40}>
              <Link to={`/practice/${s.id}`} className="editorial-row grid grid-cols-[auto_1fr] items-center gap-4 border-b border-zinc-200 py-5 sm:grid-cols-[auto_1fr_auto] sm:gap-7" aria-label={`${s.titleAr} — ${st.label}`}>
                <span className="index-num text-4xl sm:text-6xl" dir="ltr">{String(STORIES.indexOf(s) + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge className="en" >{s.level}</Badge>
                    <Badge className="bg-white text-zinc-600 ring-1 ring-inset ring-zinc-300">{s.kind === 'story' ? 'قصة' : `حوار · ${s.situation ?? ''}`}</Badge>
                    <Badge className={st.cls}>{st.label}</Badge>
                  </span>
                  <span className="en mt-2 block truncate text-left text-lg font-semibold text-zinc-900 sm:text-xl" dir="ltr">{s.titleEn}</span>
                  <span className="mt-0.5 block font-medium text-zinc-600">{s.titleAr}</span>
                  <span className="mt-2 flex max-w-xs items-center gap-3">
                    <ProgressBar value={pct} className="h-1.5" />
                    <span className="en shrink-0 text-xs font-semibold text-zinc-500" dir="ltr">{pct}%</span>
                  </span>
                </span>
                <span className="col-span-2 text-sm text-zinc-500 sm:col-span-1 sm:text-left">
                  {s.lines.length} سطرًا · نحو {s.minutes} دقائق
                  <span className="mt-1 block font-semibold text-zinc-900">{progress.completed[s.id] ? 'إعادة التدريب' : pct > 0 ? `متابعة من السطر ${(progress.resume[s.id] ?? 0) + 1}` : 'ابدأ'} ←</span>
                </span>
              </Link>
            </Reveal>
          )
        })}
      </div>
      {list.length === 0 && <p className="py-16 text-center text-zinc-500">لا نتائج مطابقة — جرّب كلمة بحث أخرى أو أعد ضبط المرشحات.</p>}
    </div>
  )
}
