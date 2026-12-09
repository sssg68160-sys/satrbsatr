import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MINIMAL_PAIRS } from '../data/content'
import { localDay, speak, useProgress, withXp } from '../lib/store'
import { CHALLENGE_TYPE_LABELS, CHALLENGE_XP, dailyChallenge } from '../lib/daily'
import { Button } from '../components/ui/button'
import { SectionHead } from '../components/editorial'
import { Reveal } from '../components/shared'
import { WordOfDayCard } from '../components/daily-cards'

type Phase = 'idle' | 'wrong' | 'correct'

/**
 * Daily Challenge — one short exercise per local day, built deterministically
 * from the published content (a story line or a minimal pair). The first
 * success of the day awards +10 XP through the auditable withXp path and is
 * recorded in progress.dailyDone; further attempts are practice only.
 */
export default function Challenge() {
  const { progress, update } = useProgress()
  const today = localDay()
  const c = useMemo(() => dailyChallenge(today), [today])
  const alreadyDone = Boolean(progress.dailyDone[today])
  const awardedRef = useRef(false)
  const [phase, setPhase] = useState<Phase>('idle')
  // order state
  const [picked, setPicked] = useState<number[]>([])
  // cloze state
  const [typed, setTyped] = useState('')
  // translate / listen state
  const [choice, setChoice] = useState<string | null>(null)

  const pair = c.pairIdx !== undefined ? MINIMAL_PAIRS[c.pairIdx] : null
  const pairTargetWord = pair ? (c.pairTarget === 'a' ? pair.a : pair.b) : ''

  const succeed = () => {
    setPhase('correct')
    if (!alreadyDone && !awardedRef.current) {
      awardedRef.current = true
      update(p => ({ ...withXp(p, CHALLENGE_XP, 'daily-challenge'), dailyDone: { ...p.dailyDone, [today]: true } }))
    }
  }
  const fail = () => setPhase('wrong')

  const checkOrder = () => {
    const built = picked.map(i => c.tokens![i]).join(' ')
    const target = c.lineEn.replace(/[.!?]/g, '').split(/\s+/).filter(Boolean).join(' ')
    if (built === target) succeed(); else fail()
  }
  const checkCloze = () => {
    if (typed.trim().toLowerCase() === c.word!.en.toLowerCase()) succeed(); else fail()
  }
  const pickTranslate = (opt: string) => { setChoice(opt); if (opt === c.word!.ar) succeed(); else fail() }
  const pickListen = (w: string) => { setChoice(w); if (w === pairTargetWord) succeed(); else fail() }

  const clozeParts = c.type === 'cloze' && c.word
    ? c.lineEn.split(new RegExp(`\\b${c.word.en.replace(/[.*+?^${'{}'}()|[\]\\]/g, '\\$&')}\\b`, 'i'))
    : null

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <SectionHead eyebrow="Daily challenge" title="تحدي اليوم"
        lead={`${CHALLENGE_TYPE_LABELS[c.type]} · من محتوى الموقع الحقيقي · أول إنجاز اليوم يمنحك ${CHALLENGE_XP} نقطة خبرة.`} />
      {alreadyDone && phase !== 'correct' && (
        <p className="mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium leading-7 text-green-800">
          أنجزت تحدي اليوم بالفعل ✓ — ما يلي تدريب إضافي بلا نقاط إضافية.
        </p>
      )}
      <Reveal>
        <div className="cat-rose cat-card step-in mt-8 rounded-3xl p-6 sm:p-8">
          {c.type === 'order' && (
            <>
              <p className="leading-8 text-zinc-600">رتّب الكلمات لتكوين الجملة الصحيحة. معناها: <span className="font-semibold text-zinc-900">{c.lineAr}</span></p>
              <div className="mt-5 flex min-h-14 flex-wrap items-center gap-2 rounded-xl bg-white/80 p-3" dir="ltr" aria-live="polite">
                {picked.length === 0 && <span className="text-sm text-zinc-400">اختر الكلمات بالترتيب…</span>}
                {picked.map(i => (
                  <span key={i} className="en rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white">{c.tokens![i]}</span>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2" dir="ltr">
                {c.tokens!.map((t, i) => (
                  <button key={i} disabled={picked.includes(i)} onClick={() => { setPicked(p => [...p, i]); setPhase('idle') }}
                    className="en rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium transition hover:border-teal-600 disabled:opacity-30">{t}</button>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button onClick={checkOrder} disabled={picked.length !== c.tokens!.length}>تحقق</Button>
                <Button variant="outline" onClick={() => { setPicked([]); setPhase('idle') }}>إعادة الترتيب</Button>
                <Link to={`/practice/${c.story.id}`} className="inline-flex items-center px-2 text-sm font-semibold text-zinc-600 underline decoration-zinc-300 underline-offset-4">افتح القصة كاملة</Link>
              </div>
            </>
          )}

          {c.type === 'cloze' && c.word && clozeParts && (
            <>
              <p className="leading-8 text-zinc-600">أكمل الكلمة الناقصة في الجملة (معناها بالعربية: <span className="font-semibold text-zinc-900">{c.word.ar}</span>):</p>
              <p className="en mt-5 text-left text-xl leading-10 text-zinc-900" dir="ltr">
                {clozeParts[0]}<span className="mx-1 inline-block min-w-20 border-b-2 border-dashed border-rose-400 px-1 text-center font-bold text-rose-700">{typed || '______'}</span>{clozeParts.slice(1).join(c.word.en)}
              </p>
              <p className="mt-2 leading-7 text-zinc-500">{c.lineAr}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="cloze-input">اكتب الكلمة الناقصة بالإنجليزية</label>
                <input id="cloze-input" dir="ltr" value={typed} onChange={e => { setTyped(e.target.value); setPhase('idle') }}
                  onKeyDown={e => { if (e.key === 'Enter') checkCloze() }} autoComplete="off" spellCheck={false}
                  className="en w-56 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700" placeholder="Type the missing word" />
                <Button onClick={checkCloze} disabled={!typed.trim()}>تحقق</Button>
                <Button variant="ghost" onClick={() => speak(c.lineEn, 0.9)}>استمع للجملة</Button>
              </div>
            </>
          )}

          {c.type === 'translate' && c.word && (
            <>
              <p className="leading-8 text-zinc-600">ما الترجمة الصحيحة لهذه الكلمة؟</p>
              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <span className="en text-3xl font-extrabold text-zinc-900" dir="ltr">{c.word.en}</span>
                <span className="en text-sm text-zinc-500" dir="ltr">{c.word.ipa}</span>
                <Button variant="ghost" onClick={() => speak(c.word!.en, 0.9)}>استمع</Button>
              </div>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
                {c.options!.map(opt => (
                  <button key={opt} onClick={() => pickTranslate(opt)} aria-pressed={choice === opt}
                    className={`rounded-xl border p-4 text-lg font-semibold transition-all active:scale-[.99] ${choice === opt ? (opt === c.word!.ar ? 'border-green-600 bg-green-50 text-green-900' : 'border-red-400 bg-red-50 text-red-900') : 'border-zinc-200 bg-white hover:border-zinc-400'}`}>{opt}</button>
                ))}
              </div>
              <p className="mt-4 text-sm leading-7 text-zinc-500">من قصة «{c.story.titleAr}» — الجملة: <span className="en" dir="ltr">{c.lineEn}</span></p>
            </>
          )}

          {c.type === 'listen' && pair && (
            <>
              <p className="leading-8 text-zinc-600">ستسمع إحدى الكلمتين المتشابهتين في النطق (<span className="en font-semibold" dir="ltr">{pair.focus}</span> — {pair.focusAr}). أيّ كلمة سمعت؟</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => speak(pairTargetWord, 0.85)}>استمع</Button>
                <Button variant="outline" onClick={() => speak(pairTargetWord, 0.7)}>إعادة أبطأ</Button>
              </div>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2" dir="ltr">
                {[pair.a, pair.b].map(w => (
                  <button key={w} onClick={() => pickListen(w)} aria-pressed={choice === w}
                    className={`en rounded-xl border p-4 text-xl font-bold transition-all active:scale-[.99] ${choice === w ? (w === pairTargetWord ? 'border-green-600 bg-green-50 text-green-900' : 'border-red-400 bg-red-50 text-red-900') : 'border-zinc-200 bg-white hover:border-zinc-400'}`}>
                    {w}<span className="mt-1 block text-sm font-medium text-zinc-500">{w === pair.a ? pair.aAr : pair.bAr}</span>
                  </button>
                ))}
              </div>
              <Link to="/pronunciation" className="mt-4 inline-block text-sm font-semibold text-zinc-600 underline decoration-zinc-300 underline-offset-4">تدرّب أكثر في ركن النطق</Link>
            </>
          )}

          {phase === 'correct' && (
            <p className="pop-success mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 font-semibold leading-7 text-green-800" role="status">
              أحسنت! أجبت بشكل صحيح{!alreadyDone ? ` — أضفنا ${CHALLENGE_XP} نقطة خبرة إلى رصيدك.` : ' (تدريب إضافي بلا نقاط).'} عد غدًا لتحدٍّ جديد.
            </p>
          )}
          {phase === 'wrong' && (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-medium leading-7 text-red-800" role="alert">
              ليست الإجابة الصحيحة بعد — راجع وحاول مجددًا، المحاولات غير محدودة.
            </p>
          )}
        </div>
      </Reveal>

      <div className="mt-8"><WordOfDayCard /></div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/stories"><Button variant="outline">تصفح القصص</Button></Link>
        <Link to="/review"><Button variant="outline">مراجعة كلماتي</Button></Link>
      </div>
    </div>
  )
}
