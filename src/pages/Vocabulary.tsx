import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ALL_WORDS, STORIES } from '../data/content'
import { speak, useProgress, type SavedWord } from '../lib/store'
import { newSrs } from '../lib/srs'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { SectionHead } from '../components/editorial'

type StatusFilter = 'all' | 'saved' | 'due' | 'mastered'
type SortMode = 'curriculum' | 'alpha' | 'dueFirst'

/** First real context for each word, taken from the story lines themselves. */
const CONTEXT = (() => {
  const m = new Map<string, { line: string; storyAr: string; storyId: string }>()
  for (const s of STORIES) for (const l of s.lines) for (const wd of l.words) {
    const k = wd.en.toLowerCase()
    if (!m.has(k)) m.set(k, { line: l.en, storyAr: s.titleAr, storyId: s.id })
  }
  return m
})()

const isMastered = (w: SavedWord) => w.srs.intervalDays >= 6
const isDue = (w: SavedWord) => w.srs.dueAt <= Date.now()

function statusOf(saved?: SavedWord): { label: string; cls: string } {
  if (!saved) return { label: 'غير محفوظة', cls: 'text-zinc-500' }
  if (isDue(saved)) return { label: 'مستحقة الآن', cls: 'font-semibold text-teal-800' }
  if (isMastered(saved)) return { label: 'أتقنتها', cls: 'font-semibold text-green-700' }
  const days = Math.max(1, Math.ceil((saved.srs.dueAt - Date.now()) / 86400000))
  return { label: `موعدها بعد ${days} ${days === 1 ? 'يوم' : 'أيام'}`, cls: 'text-zinc-500' }
}

export default function Vocabulary() {
  const { progress, update } = useProgress()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortMode>('curriculum')
  const [open, setOpen] = useState<string | null>(null)

  const savedCount = Object.keys(progress.saved).length
  const dueCount = Object.values(progress.saved).filter(isDue).length

  const list = useMemo(() => {
    const filtered = ALL_WORDS.filter(wd => {
      const saved = progress.saved[wd.en.toLowerCase()]
      if (status === 'saved' && !saved) return false
      if (status === 'due' && !(saved && isDue(saved))) return false
      if (status === 'mastered' && !(saved && isMastered(saved))) return false
      return wd.en.toLowerCase().includes(q.toLowerCase()) || wd.ar.includes(q)
    })
    if (sort === 'alpha') return [...filtered].sort((a, b) => a.en.localeCompare(b.en))
    if (sort === 'dueFirst') return [...filtered].sort((a, b) => {
      const sa = progress.saved[a.en.toLowerCase()], sb = progress.saved[b.en.toLowerCase()]
      const rank = (s?: SavedWord) => !s ? 2 : isDue(s) ? 0 : 1
      return rank(sa) - rank(sb) || (sa?.srs.dueAt ?? 0) - (sb?.srs.dueAt ?? 0)
    })
    return filtered
  }, [progress.saved, q, status, sort])

  const removeWord = (key: string) => update(p => { const saved = { ...p.saved }; delete saved[key]; return { ...p, saved } })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <SectionHead eyebrow="Vocabulary" title="كلماتي" lead={`كل كلمات القصص والحوارات مع معناها ونطقها وسياقها. لديك ${savedCount} كلمة محفوظة${dueCount > 0 ? `، منها ${dueCount} مستحقة للمراجعة الآن` : ''}.`} />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Input value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث بكلمة إنجليزية أو معنى عربي…" className="max-w-sm" aria-label="بحث في الكلمات" />
        <div className="flex gap-2" role="group" aria-label="تصفية حسب حالة المراجعة">
          {([['all', 'الكل'], ['saved', 'المحفوظة فقط'], ['due', 'مستحقة اليوم'], ['mastered', 'أتقنتها']] as [StatusFilter, string][]).map(([v, label]) => (
            <button key={v} onClick={() => setStatus(v)} aria-pressed={status === v}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${status === v ? 'bg-teal-700 text-white' : 'bg-white text-zinc-600 ring-1 ring-inset ring-zinc-300 hover:text-zinc-900'}`}>
              {label}
            </button>
          ))}
        </div>
        <label className="ms-auto flex items-center gap-2 text-sm font-medium text-zinc-500">
          الترتيب
          <select value={sort} onChange={e => setSort(e.target.value as SortMode)} aria-label="ترتيب الكلمات"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700">
            <option value="curriculum">حسب ترتيب القصص</option>
            <option value="alpha">أبجدي (A–Z)</option>
            <option value="dueFirst">المستحقة أولًا</option>
          </select>
        </label>
      </div>

      <div className="mt-6 border-t border-zinc-200">
        {list.map(wd => {
          const key = wd.en.toLowerCase()
          const saved = progress.saved[key]
          const st = statusOf(saved)
          const ctx = CONTEXT.get(key)
          const snippet = saved?.source || ctx?.line || ''
          const expanded = open === key
          return (
            <div key={wd.en} className="border-b border-zinc-200">
              <button type="button" onClick={() => setOpen(expanded ? null : key)} aria-expanded={expanded}
                className="editorial-row grid w-full grid-cols-[1fr_auto] items-center gap-3 py-4 text-start sm:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)_auto] sm:gap-5">
                <span className="min-w-0">
                  <span className="en block truncate text-left text-lg font-semibold text-zinc-900" dir="ltr">{wd.en}</span>
                  <span className="en block text-left text-sm text-zinc-500" dir="ltr">{wd.ipa}</span>
                </span>
                <Badge className="en justify-self-start">{wd.pos}</Badge>
                <span className="col-span-2 min-w-0 sm:col-span-1">
                  <span className="block font-medium text-zinc-700">{wd.ar}</span>
                  {snippet && <span className="en mt-0.5 block truncate text-left text-sm text-zinc-500" dir="ltr">“{snippet}”</span>}
                </span>
                <span className={`justify-self-end text-sm ${st.cls}`}>{st.label}</span>
              </button>
              {expanded && (
                <div className="pb-5 ps-1 sm:ps-4">
                  {ctx && <p className="text-sm leading-7 text-zinc-500">من قصة «{ctx.storyAr}» — <Link to={`/practice/${ctx.storyId}`} className="font-semibold text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">افتحها في سياقها</Link></p>}
                  {saved && <p className="mt-1 text-sm text-zinc-500">مراجعاتك الناجحة: {saved.srs.reps} · الفترة الحالية: {saved.srs.intervalDays} يوم</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => speak(wd.en, 0.9)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="me-1"><path d="M8 5.5v13l11-6.5z" /></svg>
                      استمع
                    </Button>
                    {saved
                      ? <>
                          <Link to="/review"><Button>اذهب إلى المراجعة</Button></Link>
                          <Button variant="outline" onClick={() => removeWord(key)}>إزالة من المحفوظة</Button>
                        </>
                      : <Button onClick={() => update(p => ({ ...p, saved: { ...p.saved, [key]: { ...wd, source: '', srs: newSrs() } } }))}>احفظ للمراجعة</Button>}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {list.length === 0 && <p className="py-16 text-center text-zinc-500">لا نتائج مطابقة — جرّب كلمة أخرى أو غيّر مرشح الحالة.</p>}
    </div>
  )
}
