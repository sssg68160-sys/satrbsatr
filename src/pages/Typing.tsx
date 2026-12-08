import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { STORIES, type WordEntry } from '../data/content'
import { markLineComplete, speak, useProgress } from '../lib/store'
import { useAuth } from '../lib/auth'
import { endLearningSession, logAttemptQueued, startLearningSession } from '../lib/sync'
import { wpm as calcWpm, accuracy } from '../lib/calc'
import { newSrs } from '../lib/srs'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Progress } from '../components/ui/progress'
import { Accordion } from '../components/ui/accordion'

type Mode = 'guided' | 'dictation' | 'recall' | 'shadow'
type Phase = 'attempt' | 'checked' | 'revealed'

/* ---------- word-level diff helpers (dictation & recall) ---------- */
type DiffEntry =
  | { type: 'ok'; target: string; typed: string }
  | { type: 'wrong' | 'close'; target: string; typed: string }
  | { type: 'missing'; target: string }
  | { type: 'extra'; typed: string }

const normWord = (w: string) => w.toLowerCase().replace(/[.,!?;:"“”()«»]/g, '').trim()

function lev(a: string, b: string): number {
  const m = a.length, n = b.length
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[n]
}

/** Align typed words to target words via LCS; leftovers become wrong/close/missing/extra. */
function diffWords(target: string[], typed: string[]): DiffEntry[] {
  const t = target.map(normWord), u = typed.map(normWord)
  const m = t.length, n = u.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = t[i] === u[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: DiffEntry[] = []
  const tBuf: number[] = [], uBuf: number[] = []
  const flush = () => {
    const pairs = Math.min(tBuf.length, uBuf.length)
    for (let k = 0; k < pairs; k++) {
      const tw = target[tBuf[k]], uw = typed[uBuf[k]]
      out.push(lev(normWord(tw), normWord(uw)) <= 2 ? { type: 'close', target: tw, typed: uw } : { type: 'wrong', target: tw, typed: uw })
    }
    for (let k = pairs; k < tBuf.length; k++) out.push({ type: 'missing', target: target[tBuf[k]] })
    for (let k = pairs; k < uBuf.length; k++) out.push({ type: 'extra', typed: typed[uBuf[k]] })
    tBuf.length = 0; uBuf.length = 0
  }
  let i = 0, j = 0
  while (i < m && j < n) {
    if (t[i] === u[j]) { flush(); out.push({ type: 'ok', target: target[i], typed: typed[j] }); i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { tBuf.push(i); i++ }
    else { uBuf.push(j); j++ }
  }
  while (i < m) { tBuf.push(i); i++ }
  while (j < n) { uBuf.push(j); j++ }
  flush()
  return out
}

interface CheckResult { entries: DiffEntry[]; acc: number; okCount: number; totalWords: number; correctChars: number; passed: boolean }

const MODES: { value: Mode; label: string }[] = [
  { value: 'guided', label: 'كتابة موجّهة' },
  { value: 'dictation', label: 'إملاء سمعي' },
  { value: 'recall', label: 'استرجاع من الذاكرة' },
  { value: 'shadow', label: 'محاكاة صوتية' },
]

export default function Typing() {
  const { id } = useParams()
  const story = STORIES.find(s => s.id === id) ?? STORIES[0]
  const { progress, recordLine, update } = useProgress()
  const { user } = useAuth()
  const sessionRef = useRef<string | null>(null)
  /** Cloud log of a counted attempt (signed-in users only); failures are queued locally and flushed on the next sync — never lost, never blocking. */
  const logAttempt = (correct: number, total: number, ms: number, errors: number) => {
    if (user) void logAttemptQueued(user.id, { storyId: story.id, lineEn: target, correct, total, errors, elapsedMs: ms, sessionId: sessionRef.current })
  }
  // Open a learning_sessions row for this visit and close it on exit, so
  // attempts belong to a real session instead of floating unattached.
  useEffect(() => {
    if (!user) return
    let cancelled = false
    startLearningSession(user.id, story.id).then(id => { if (!cancelled) sessionRef.current = id })
    return () => {
      cancelled = true
      const id = sessionRef.current
      sessionRef.current = null
      if (id) void endLearningSession(id)
    }
  }, [user?.id, story.id]) // eslint-disable-line
  const [idx, setIdx] = useState(() => Math.min(progress.resume[story.id] ?? 0, story.lines.length - 1))
  const [mode, setMode] = useState<Mode>('guided')
  const [typed, setTyped] = useState('')
  const [phase, setPhase] = useState<Phase>('attempt')
  const [result, setResult] = useState<CheckResult | null>(null)
  // Line completion is PERSISTENT (progress.completedLines): it survives
  // refresh, logout and device changes, and re-completing a recorded line
  // earns nothing twice.
  const completedLines = progress.completedLines[story.id] ?? []
  const [tainted, setTainted] = useState<number[]>([])
  const [rate, setRate] = useState(1)
  const [selected, setSelected] = useState<WordEntry | null>(null)
  const [finished, setFinished] = useState(false)
  const [session, setSession] = useState({ correct: 0, total: 0, ms: 0, errors: 0 })
  const startRef = useRef<number>(Date.now())
  const inputRef = useRef<HTMLInputElement>(null)
  const line = story.lines[idx]
  const target = line.en
  const threshold = mode === 'dictation' ? 80 : 85

  useEffect(() => { inputRef.current?.focus(); startRef.current = Date.now() }, [idx, mode])
  useEffect(() => { update(p => ({ ...p, resume: { ...p.resume, [story.id]: idx } })) }, [idx]) // eslint-disable-line

  const live = useMemo(() => {
    let correct = 0
    for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++
    return { correct, errors: typed.length - correct }
  }, [typed, target])

  /** Words of the target that currently contain a wrong character (guided mode). */
  const errorWords = useMemo(() => {
    if (mode !== 'guided') return [] as { target: string; typed: string }[]
    const out: { target: string; typed: string }[] = []
    let pos = 0
    for (const w of target.split(' ')) {
      const slice = typed.slice(pos, pos + w.length)
      if (slice.length > 0 && slice !== w) out.push({ target: w, typed: slice })
      pos += w.length + 1
    }
    return out
  }, [typed, target, mode])

  const resetAttempt = () => { setTyped(''); setPhase('attempt'); setResult(null); setSelected(null) }
  const goTo = (n: number) => { setIdx(n); resetAttempt() }
  const goNext = () => { if (idx + 1 < story.lines.length) goTo(idx + 1) }
  const goPrev = () => { if (idx > 0) goTo(idx - 1) }
  const switchMode = (m: Mode) => { setMode(m); resetAttempt() }

  const markComplete = (i: number) => {
    if (completedLines.includes(i)) return
    let justFinished = false
    update(p => {
      const r = markLineComplete(p, story.id, i, story.lines.length)
      justFinished = r.justCompletedStory
      return r.progress
    })
    if (justFinished) setFinished(true)
  }

  /* Guided: advance is possible only with a perfectly correct line. */
  const guidedAdvance = () => {
    if (typed !== target) return
    const ms = Date.now() - startRef.current
    if (!completedLines.includes(idx)) {
      recordLine(target.length, target.length, ms)
      logAttempt(target.length, target.length, ms, 0)
      setSession(s => ({ ...s, correct: s.correct + target.length, total: s.total + target.length, ms: s.ms + ms }))
      markComplete(idx)
    }
    goNext()
  }

  /* Dictation / recall: check the attempt, diff it, count it only above threshold. */
  const doCheck = () => {
    if (phase !== 'attempt' || !typed.trim()) return
    const tw = target.split(/\s+/).filter(Boolean)
    const uw = typed.trim().split(/\s+/).filter(Boolean)
    const entries = diffWords(tw, uw)
    const okCount = entries.filter(e => e.type === 'ok').length
    const acc = accuracy(okCount, tw.length)
    const correctChars = Math.min(target.length,
      entries.reduce((s, e) => s + (e.type === 'ok' ? e.target.length : 0), 0) + Math.max(0, okCount - 1))
    const passed = acc >= threshold
    setResult({ entries, acc, okCount, totalWords: tw.length, correctChars, passed })
    setPhase('checked')
    if (passed && !completedLines.includes(idx) && !tainted.includes(idx)) {
      const ms = Date.now() - startRef.current
      recordLine(correctChars, target.length, ms, { xp: Math.round(10 * acc / 100) })
      logAttempt(correctChars, target.length, ms, tw.length - okCount)
      setSession(s => ({ correct: s.correct + correctChars, total: s.total + target.length, ms: s.ms + ms, errors: s.errors + (tw.length - okCount) }))
      markComplete(idx)
    }
  }

  const reveal = () => {
    setPhase('revealed')
    if (!tainted.includes(idx)) setTainted(t => [...t, idx])
  }
  const skipLine = () => goNext()

  const saveWord = (wd: WordEntry) => update(p => ({
    ...p, saved: { ...p.saved, [wd.en.toLowerCase()]: { ...wd, source: target, srs: p.saved[wd.en.toLowerCase()]?.srs ?? newSrs() } },
  }))
  const saved = (en: string) => Boolean(progress.saved[en.toLowerCase()])
  const lineDone = completedLines.includes(idx)
  const studyVisible = mode === 'guided' || mode === 'shadow' || phase !== 'attempt'

  if (finished) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <Badge>اكتملت الجلسة</Badge>
        <h1 className="mt-4 text-3xl font-bold text-zinc-900">{story.titleAr} — أحسنت</h1>
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="rounded-xl border border-zinc-200 p-4"><div className="en text-2xl font-bold" dir="ltr">{calcWpm(session.correct, session.ms)}</div><div className="mt-1 text-sm text-zinc-500">كلمة / دقيقة</div></div>
          <div className="rounded-xl border border-zinc-200 p-4"><div className="en text-2xl font-bold" dir="ltr">{accuracy(session.correct, session.total)}%</div><div className="mt-1 text-sm text-zinc-500">الدقة</div></div>
          <div className="rounded-xl border border-zinc-200 p-4"><div className="en text-2xl font-bold" dir="ltr">{session.errors}</div><div className="mt-1 text-sm text-zinc-500">أخطاء</div></div>
        </div>
        <p className="mt-4 text-sm text-zinc-500">أكملت كل سطور القصة بشكل صحيح فحصلت على +25 XP لإكمال القصة. الخطوة التالية الأقوى للذاكرة: اختبار متنوّع الآن وأنت تتذكّر.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to={`/quiz/${story.id}`}><Button>اختبار القصة</Button></Link>
          <Link to="/stories"><Button variant="outline">عودة للمكتبة</Button></Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-semibold text-zinc-900">{story.titleAr}</h1>
          <p className="en text-left text-sm text-zinc-400" dir="ltr">{story.titleEn} · {story.level}</p>
        </div>
        <Badge>السطر {idx + 1} من {story.lines.length}{lineDone ? ' · مُحتسب ✓' : ''}</Badge>
      </div>
      <Progress value={(completedLines.length / story.lines.length) * 100} className="mt-4" />

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => speak(target, rate)}>استمع للسطر</Button>
        <Button variant="secondary" onClick={() => setRate(rate === 1 ? 0.75 : 1)}>السرعة: <span dir="ltr">{rate}×</span></Button>
        {MODES.map(m => (
          <Button key={m.value} variant={mode === m.value ? 'default' : 'ghost'} onClick={() => switchMode(m.value)} aria-pressed={mode === m.value}>{m.label}</Button>
        ))}
      </div>

      <p className="mt-10 text-lg leading-9 text-zinc-600">{line.ar}</p>

      <div className="mt-4 cursor-text rounded-xl border border-zinc-200 bg-white p-5" onClick={() => inputRef.current?.focus()}>
        {mode === 'guided' && (
          <p className="en text-xl leading-10 tracking-wide sm:text-2xl" dir="ltr" aria-label={target}>
            {target.split('').map((ch, i) => (
              <span key={i} className={`char ${i < typed.length ? (typed[i] === ch ? 'char-correct pop' : 'char-wrong') : 'text-zinc-300'}`}>{ch === ' ' ? '\u00A0' : ch}</span>
            ))}
            <span className="caret-blink text-zinc-900">|</span>
          </p>
        )}
        {mode === 'shadow' && (
          <p className="en text-xl leading-10 tracking-wide text-zinc-800 sm:text-2xl" dir="ltr">{target}</p>
        )}
        {(mode === 'dictation' || mode === 'recall') && phase === 'attempt' && (
          <p className="text-lg leading-9 text-zinc-400">
            {mode === 'dictation' ? 'استمع واكتب ما تسمعه — النص الإنجليزي مخفي حتى تتحقق بنفسك.' : 'اكتب الجملة الإنجليزية من ذاكرتك اعتمادًا على المعنى العربي أعلاه — دون النظر إلى النص.'}
          </p>
        )}
        {(mode === 'dictation' || mode === 'recall') && phase === 'revealed' && (
          <>
            <p className="en text-xl leading-10 tracking-wide text-zinc-800 sm:text-2xl" dir="ltr">{target}</p>
            <p className="mt-2 text-sm text-amber-600">هذه هي الإجابة الصحيحة — لن يُحتسب هذا السطر لأنه كُشف قبل إتمامه.</p>
          </>
        )}
        {(mode === 'dictation' || mode === 'recall') && phase === 'checked' && result && (
          <p className="en text-xl leading-10 tracking-wide sm:text-2xl" dir="ltr" aria-label={target}>
            {result.entries.filter((e): e is Exclude<DiffEntry, { type: 'extra' }> => e.type !== 'extra').map((e, i) => (
              <span key={i} className={e.type === 'ok' ? 'text-green-700' : e.type === 'missing' ? 'text-red-600 underline decoration-dotted' : 'text-red-600'}>
                {e.target}{' '}
              </span>
            ))}
          </p>
        )}
        {mode !== 'shadow' && (
          <input ref={inputRef} value={typed}
            onChange={e => setTyped(mode === 'guided' ? e.target.value.slice(0, target.length) : e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { if (mode === 'guided') guidedAdvance(); else if (phase === 'attempt') doCheck() } }}
            className="en mt-3 w-full border-t border-zinc-100 pt-3 text-base text-zinc-900 outline-none placeholder:text-zinc-300" dir="ltr"
            placeholder={mode === 'guided' ? 'Type here, then press Enter' : mode === 'dictation' ? 'Type what you hear' : 'Type the sentence from memory'}
            aria-label="اكتب الجملة الإنجليزية هنا" autoComplete="off" autoCapitalize="off" spellCheck={false}
            disabled={phase !== 'attempt' && mode !== 'guided'} />
        )}
        {mode === 'shadow' && <p className="mt-3 border-t border-zinc-100 pt-3 text-sm leading-7 text-zinc-500">استمع للسطر ثم ردّده بصوت مرتفع محاولًا تقليد النطق والإيقاع. المحاكاة تدريب نطق — لا تُحتسب سطرًا مكتملًا.</p>}
      </div>

      {/* controls per mode / phase */}
      {mode === 'guided' && (
        <>
          <div className="mt-3 flex items-center justify-between text-sm text-zinc-500">
            <span>الأخطاء في هذا السطر: <span dir="ltr">{live.errors}</span></span>
            <span className="flex gap-2">
              <Button variant="ghost" onClick={goPrev} disabled={idx === 0}>→ السطر السابق</Button>
              <Button onClick={guidedAdvance} disabled={typed !== target}>السطر التالي ←</Button>
            </span>
          </div>
          {typed.length === target.length && typed !== target && <p className="mt-2 text-sm text-amber-600">وصلت لنهاية السطر لكن توجد أحرف خاطئة — صحّح الأحرف الحمراء لتتمكن من المتابعة.</p>}
          {errorWords.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-zinc-800">كلمات فيها أخطاء — قارن وصحّح:</p>
              <ul className="mt-2 space-y-1 text-sm leading-7 text-zinc-600">
                {errorWords.map((w, i) => (
                  <li key={i}>كتبتَ <span className="en font-medium text-red-600" dir="ltr">{w.typed}</span> والصحيحة <span className="en font-medium text-green-700" dir="ltr">{w.target}</span></li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {(mode === 'dictation' || mode === 'recall') && (
        <div className="mt-3">
          {phase === 'attempt' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex gap-2">
                <Button variant="ghost" onClick={goPrev} disabled={idx === 0}>→ السطر السابق</Button>
                <Button variant="ghost" onClick={() => speak(target, rate)}>إعادة الاستماع</Button>
              </span>
              <span className="flex gap-2">
                <Button variant="outline" onClick={reveal}>إظهار الإجابة</Button>
                <Button onClick={doCheck} disabled={!typed.trim()}>تحقق</Button>
              </span>
            </div>
          )}
          {phase === 'checked' && result && (
            <div className={`rounded-xl border p-4 ${result.passed ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
              <p className="font-medium text-zinc-900">
                الدقة: <span dir="ltr">{result.acc}%</span> ({result.okCount} من {result.totalWords} كلمات صحيحة)
                {result.passed ? ' — أحسنت، احتُسب هذا السطر.' : ` — تحتاج ${threshold}% على الأقل ليُحتسب السطر.`}
              </p>
              {result.entries.some(e => e.type !== 'ok') ? (
                <ul className="mt-2 space-y-1 text-sm leading-7 text-zinc-600">
                  {result.entries.filter(e => e.type !== 'ok').map((e, i) => (
                    <li key={i}>
                      {e.type === 'missing' && <>كلمة ناقصة: <span className="en font-medium text-red-600" dir="ltr">{e.target}</span> — لم تكتبها.</>}
                      {e.type === 'extra' && <>كلمة زائدة: <span className="en font-medium text-red-600" dir="ltr">{e.typed}</span> — ليست في الجملة.</>}
                      {e.type === 'wrong' && <>كتبتَ <span className="en font-medium text-red-600" dir="ltr">{e.typed}</span> بدل <span className="en font-medium text-green-700" dir="ltr">{e.target}</span>.</>}
                      {e.type === 'close' && <>كتبتَ <span className="en font-medium text-amber-600" dir="ltr">{e.typed}</span> — قريبة إملائيًا من <span className="en font-medium text-green-700" dir="ltr">{e.target}</span> لكنها ليست صحيحة تمامًا.</>}
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-zinc-600">كل الكلمات صحيحة — عمل ممتاز.</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {result.passed
                  ? <Button onClick={goNext} disabled={idx + 1 >= story.lines.length}>السطر التالي ←</Button>
                  : <>
                    <Button onClick={resetAttempt}>حاول مجددًا</Button>
                    <Button variant="outline" onClick={() => speak(target, rate)}>أعد الاستماع</Button>
                    <Button variant="ghost" onClick={reveal}>إظهار الإجابة</Button>
                  </>}
              </div>
            </div>
          )}
          {phase === 'revealed' && (
            <div className="mt-1 flex flex-wrap gap-2">
              <Button variant="outline" onClick={skipLine} disabled={idx + 1 >= story.lines.length}>تخطّي هذا السطر (دون احتساب) ←</Button>
              <Button variant="ghost" onClick={goPrev} disabled={idx === 0}>→ السطر السابق</Button>
            </div>
          )}
        </div>
      )}

      {mode === 'shadow' && (
        <div className="mt-3 flex items-center justify-between">
          <Button variant="ghost" onClick={goPrev} disabled={idx === 0}>→ السطر السابق</Button>
          <Button variant="secondary" onClick={goNext} disabled={idx + 1 >= story.lines.length}>السطر التالي ←</Button>
        </div>
      )}

      {studyVisible && (
        <div className="mt-8">
          <p className="text-sm font-medium text-zinc-700">اضغط أي كلمة لمعناها — واحفظ ما يصعب عليك:</p>
          <div className="mt-3 flex flex-wrap gap-2" dir="ltr">
            {line.words.map(wd => (
              <button key={wd.en} onClick={() => setSelected(wd)} className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-800 transition hover:border-zinc-400">
                <span className="en font-medium">{wd.en}</span> <span className="text-xs text-zinc-400">{wd.pos}</span>{saved(wd.en) ? ' ✓' : ''}
              </button>
            ))}
          </div>
          {selected && (
            <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="en text-lg font-semibold" dir="ltr">{selected.en}</span>
                <span className="en text-sm text-zinc-500" dir="ltr">{selected.ipa}</span>
                <span className="text-sm text-zinc-400">{selected.pos}</span>
                <span className="text-base font-medium text-zinc-900">{selected.ar}</span>
              </div>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => speak(selected.en, 0.9)}>نطق الكلمة</Button>
                <Button onClick={() => saveWord(selected)} disabled={saved(selected.en)}>{saved(selected.en) ? 'محفوظة في كلماتي' : 'احفظ الكلمة'}</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {studyVisible && (
        <div className="mt-6">
          <Accordion title="لاحظ — نقطة لغوية في هذا السطر"><p className="text-sm leading-7 text-zinc-600">{line.note}</p></Accordion>
          <Accordion title="القاعدة وراء السطر">
            <p className="text-sm leading-7 text-zinc-600">كل كلمة أعلاه موسومة بنوعها (اسم، فعل، صفة…). لاحظ ترتيب الكلمات الإنجليزي: فاعل ثم فعل ثم مفعول — وقارنه بترتيب الترجمة العربية قبل أن تنتقل للسطر التالي.</p>
          </Accordion>
        </div>
      )}
    </div>
  )
}
