import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { schedule, type Grade } from '../lib/srs'
import { speak, useProgress, withXp, type SavedWord } from '../lib/store'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Tabs } from '../components/ui/tabs'

type Mode = 'flash' | 'type'
export default function Review() {
  const { progress, update } = useProgress()
  const [mode, setMode] = useState<Mode>('flash')
  const [flipped, setFlipped] = useState(false)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [checked, setChecked] = useState(false)
  const due: SavedWord[] = useMemo(() =>
    Object.values(progress.saved).filter(s => s.srs.dueAt <= Date.now()).sort((a, b) => a.srs.dueAt - b.srs.dueAt),
    [progress.saved])
  const current = due[0]

  // Genuine recall first: grading stays locked until the learner has actually
  // attempted retrieval — revealed the meaning (flash) or checked a typed answer.
  const attempted = mode === 'flash' ? flipped : checked
  const grade = (g: Grade) => {
    if (!current || !attempted) return
    const xpGain = g === 'good' ? 5 : g === 'hard' ? 2 : 0
    update(p => withXp({
      ...p, reviewsDone: p.reviewsDone + 1,
      saved: { ...p.saved, [current.en.toLowerCase()]: { ...current, srs: schedule(current.srs, g) } },
      pendingReviews: [...(p.pendingReviews ?? []), { word: current.en, grade: g, at: Date.now() }],
    }, xpGain, 'review'))
    setFlipped(false); setAnswer(''); setFeedback(''); setChecked(false)
  }
  const checkType = () => {
    if (!current) return
    const ok = answer.trim().toLowerCase() === current.en.toLowerCase()
    setChecked(true)
    setFeedback(ok ? 'صحيح! اختر «جيد» للمتابعة.' : `ليس تمامًا — الكلمة هي ${current.en}. اختر «مجددًا» لتعود قريبًا.`)
    if (ok) speak(current.en)
  }
  const switchMode = (m: Mode) => { setMode(m); setFlipped(false); setAnswer(''); setFeedback(''); setChecked(false) }

  if (!Object.keys(progress.saved).length) return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-zinc-900">لا كلمات محفوظة بعد</h1>
      <p className="mt-3 leading-8 text-zinc-500">افتح قصة، اضغط أي كلمة، واحفظها — ستظهر هنا في جدول مراجعتك المتباعدة.</p>
      <Link to="/stories"><Button className="mt-6">تصفح القصص</Button></Link>
    </div>
  )
  if (!current) return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-zinc-900">لا شيء مستحق الآن</h1>
      <p className="mt-3 leading-8 text-zinc-500">راجعت كل كلماتك في وقتها. ستظهر كلمات جديدة هنا عندما يحين موعدها حسب منحنى النسيان.</p>
      <Link to="/vocabulary"><Button className="mt-6" variant="outline">كل كلماتي</Button></Link>
    </div>
  )
  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-bold text-zinc-900">مراجعة متباعدة</h1>
      <p className="mt-2 text-zinc-500">{due.length} كلمة مستحقة الآن</p>
      <div className="mt-5"><Tabs value={mode} onChange={switchMode} options={[{ value: 'flash', label: 'بطاقات' }, { value: 'type', label: 'اكتب الكلمة' }]} /></div>
      <Card className="mt-6 p-8 text-center">
        {mode === 'flash' ? <>
          <p className="text-sm text-zinc-400">ما معنى هذه الكلمة؟</p>
          <p className="en mt-3 text-3xl font-bold text-zinc-900" dir="ltr">{current.en}</p>
          <p className="en mt-1 text-zinc-400" dir="ltr">{current.ipa}</p>
          {current.source && <p className="en mt-3 text-left text-sm text-zinc-400" dir="ltr">“{current.source}”</p>}
          {flipped ? <p className="mt-5 text-xl font-semibold text-zinc-900">{current.ar}</p>
            : <Button className="mt-5" variant="secondary" onClick={() => setFlipped(true)}>أظهر المعنى</Button>}
        </> : <>
          <p className="text-sm text-zinc-400">اكتب الكلمة الإنجليزية التي معناها:</p>
          <p className="mt-3 text-2xl font-bold text-zinc-900">{current.ar}</p>
          <div className="mt-5 flex gap-2">
            <Input value={answer} onChange={e => setAnswer(e.target.value)} onKeyDown={e => e.key === 'Enter' && checkType()} className="en" dir="ltr" placeholder="Type the word" aria-label="اكتب الكلمة الإنجليزية" />
            <Button onClick={checkType}>تحقق</Button>
          </div>
          {feedback && <p className="mt-3 text-sm leading-7 text-zinc-600">{feedback}</p>}
        </>}
        <div className="mt-6"><Button variant="ghost" onClick={() => speak(current.en, 0.9)}>استمع للكلمة</Button></div>
      </Card>
      {!attempted && <p className="mt-4 text-center text-sm text-zinc-400">حاول الاسترجاع أولًا — {mode === 'flash' ? 'اكشف المعنى' : 'اكتب الكلمة واضغط «تحقق»'} — ثم قيّم نفسك بصدق.</p>}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <Button variant="outline" disabled={!attempted} onClick={() => grade('again')}>مجددًا<span className="text-xs text-zinc-400">بعد ١٠ دقائق</span></Button>
        <Button variant="secondary" disabled={!attempted} onClick={() => grade('hard')}>صعب</Button>
        <Button disabled={!attempted} onClick={() => grade('good')}>جيد</Button>
      </div>
    </div>
  )
}
