import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { STORIES } from '../data/content'
import type { WordEntry } from '../data/content'
import { buildQuiz, gradeQuestion, QUIZ_TYPE_LABELS } from '../lib/quizgen'
import type { QuizQuestion, QuizQuestionType } from '../lib/quizgen'
import { localDay, speak, useProgress, withXp } from '../lib/store'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Progress } from '../components/ui/progress'

function WordExplanation({ word }: { word: WordEntry }) {
  return (
    <p className="mt-2 text-sm leading-7 text-zinc-500">
      <span className="en font-medium text-zinc-700" dir="ltr">{word.en}</span>
      {word.ipa && <span className="en text-zinc-400" dir="ltr"> {word.ipa}</span>}
      {word.pos && <span className="text-zinc-400"> · {word.pos}</span>}
      {' — '}{word.ar}
    </p>
  )
}

function LineExplanation({ q }: { q: QuizQuestion }) {
  return (
    <div className="mt-2 space-y-1">
      <p className="en text-left text-sm leading-7 text-zinc-700" dir="ltr">{q.line.en}</p>
      <p className="text-sm leading-7 text-zinc-500">{q.line.ar}</p>
      {q.line.note && <p className="text-sm leading-7 text-zinc-500">{q.line.note}</p>}
    </div>
  )
}

export default function Quiz() {
  const { id } = useParams()
  const story = STORIES.find(s => s.id === id) ?? STORIES[0]
  const { progress, update } = useProgress()
  const questions = useMemo(() => buildQuiz(story), [story])
  /** Typed / chosen answers for every non-word-order question. */
  const [answers, setAnswers] = useState<Record<number, string>>({})
  /** Word-order selections: question index -> positions into q.tokens (handles repeated words). */
  const [orderSel, setOrderSel] = useState<Record<number, number[]>>({})
  const [checked, setChecked] = useState(false)
  const [awardedXp, setAwardedXp] = useState(0)
  const [alreadyCounted, setAlreadyCounted] = useState(false)

  const answerFor = (q: QuizQuestion, i: number): string | string[] => {
    if (q.type === 'word-order') return (orderSel[i] ?? []).map(pos => q.tokens[pos])
    return answers[i] ?? ''
  }
  const results = questions.map((q, i) => gradeQuestion(q, answerFor(q, i)))
  const score = results.filter(Boolean).length

  const summary = useMemo(() => {
    const byType = new Map<QuizQuestionType, { a: number; c: number }>()
    questions.forEach((q, i) => {
      const cur = byType.get(q.type) ?? { a: 0, c: 0 }
      cur.a += 1
      if (results[i]) cur.c += 1
      byType.set(q.type, cur)
    })
    return [...byType.entries()]
    // results is derived from answers/orderSel each render; questions is stable per story.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, checked])

  // XP is awarded only for the first completed check of this quiz today;
  // same-day retakes are practice only, so scores can't be farmed.
  const onCheck = () => {
    const today = localDay()
    const already = (progress.quizAwarded ?? {})[story.id] === today
    const gain = already ? 0 : score * 5
    setChecked(true)
    setAwardedXp(gain)
    setAlreadyCounted(already)
    update(p => {
      const quizStats = { ...(p.quizStats ?? {}) }
      questions.forEach((q, i) => {
        const cur = quizStats[q.type] ?? { a: 0, c: 0 }
        quizStats[q.type] = { a: cur.a + 1, c: cur.c + (results[i] ? 1 : 0) }
      })
      let next = { ...p, quizStats }
      if (!already) {
        next = withXp(next, gain, 'quiz')
        next = { ...next, quizAwarded: { ...(next.quizAwarded ?? {}), [story.id]: today } }
      }
      return next
    })
  }

  const reset = () => {
    setAnswers({}); setOrderSel({}); setChecked(false); setAwardedXp(0); setAlreadyCounted(false)
  }

  const optionButton = (qIdx: number, option: string, ltr: boolean) => {
    const selected = answers[qIdx] === option
    const q = questions[qIdx]
    const isAnswer = checked && option === (q as { answer?: unknown }).answer
    const isWrongPick = checked && selected && !isAnswer
    return (
      <Button
        key={option}
        variant={selected && !checked ? 'default' : 'outline'}
        className={`${ltr ? 'en text-left' : 'text-right'} h-auto whitespace-normal py-2 leading-7 ${isAnswer ? 'border-green-600 bg-green-50 text-green-800' : ''} ${isWrongPick ? 'border-red-400 bg-red-50 text-red-700' : ''}`}
        dir={ltr ? 'ltr' : 'rtl'}
        disabled={checked}
        onClick={() => setAnswers(a => ({ ...a, [qIdx]: option }))}
      >
        {option}
      </Button>
    )
  }

  const renderQuestion = (q: QuizQuestion, i: number) => {
    switch (q.type) {
      case 'cloze-type':
        return (
          <>
            <p className="en text-left text-base leading-8 text-zinc-800" dir="ltr">{q.text}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Input value={answers[i] ?? ''} onChange={e => setAnswers(a => ({ ...a, [i]: e.target.value }))} className="en max-w-[220px]" dir="ltr" placeholder="Missing word" aria-label={`الكلمة الناقصة في السؤال ${i + 1}`} disabled={checked} />
              <Button variant="ghost" onClick={() => speak(q.line.en)}>استمع للجملة كاملة</Button>
            </div>
          </>
        )
      case 'cloze-choice':
        return (
          <>
            <p className="en text-left text-base leading-8 text-zinc-800" dir="ltr">{q.text}</p>
            <div className="mt-3 flex flex-wrap gap-2" dir="ltr">{q.options.map(o => optionButton(i, o, true))}</div>
          </>
        )
      case 'vocab-recall':
        return (
          <>
            <p className="text-base leading-8 text-zinc-800">ما الكلمة الإنجليزية التي تعني: <span className="font-semibold">{q.promptAr}</span>؟</p>
            <div className="mt-3 flex flex-wrap gap-2" dir="ltr">{q.options.map(o => optionButton(i, o, true))}</div>
          </>
        )
      case 'translate-choice':
        return (
          <>
            <p className="text-base leading-8 text-zinc-800">{q.promptAr}</p>
            <div className="mt-3 grid gap-2">{q.options.map(o => optionButton(i, o, true))}</div>
          </>
        )
      case 'reading-choice':
        return (
          <>
            <p className="en text-left text-base leading-8 text-zinc-800" dir="ltr">{q.promptEn}</p>
            <div className="mt-3 grid gap-2">{q.options.map(o => optionButton(i, o, false))}</div>
          </>
        )
      case 'word-order': {
        const sel = orderSel[i] ?? []
        return (
          <>
            <p className="text-base leading-8 text-zinc-800">رتّب الكلمات لتكوين الجملة الصحيحة:</p>
            <div className="en mt-3 flex min-h-[44px] flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-left" dir="ltr">
              {sel.length === 0
                ? <span className="text-sm text-zinc-400">اختر الكلمات بالترتيب…</span>
                : sel.map(pos => <span key={pos} className="rounded-md bg-white px-2 py-1 text-sm font-medium text-zinc-800 shadow-sm">{q.tokens[pos]}</span>)}
            </div>
            <div className="en mt-3 flex flex-wrap gap-2" dir="ltr">
              {q.tokens.map((tok, pos) => (
                <Button key={pos} variant="outline" className="en" disabled={checked || sel.includes(pos)} onClick={() => setOrderSel(s => ({ ...s, [i]: [...(s[i] ?? []), pos] }))}>{tok}</Button>
              ))}
            </div>
            {!checked && sel.length > 0 && (
              <div className="mt-2 flex gap-2">
                <Button variant="ghost" onClick={() => setOrderSel(s => ({ ...s, [i]: (s[i] ?? []).slice(0, -1) }))}>تراجع</Button>
                <Button variant="ghost" onClick={() => setOrderSel(s => ({ ...s, [i]: [] }))}>مسح الكل</Button>
              </div>
            )}
          </>
        )
      }
      case 'listening':
        return (
          <>
            <p className="text-base leading-8 text-zinc-800">استمع جيدًا، ثم اختر الجملة التي سمعتها:</p>
            <div className="mt-3">
              <Button variant="secondary" onClick={() => speak(q.spoken)}>تشغيل الجملة صوتيًا</Button>
            </div>
            <div className="mt-3 grid gap-2">{q.options.map(o => optionButton(i, o, true))}</div>
          </>
        )
    }
  }

  const renderExplanation = (q: QuizQuestion) => {
    if (q.type === 'cloze-type' || q.type === 'cloze-choice' || q.type === 'vocab-recall') {
      const word = q.word ?? q.line.words.find(w => typeof q.answer === 'string' && w.en.toLowerCase() === q.answer.toLowerCase())
      return word ? <WordExplanation word={word} /> : null
    }
    return <LineExplanation q={q} />
  }

  const correctLabel = (q: QuizQuestion): string =>
    q.type === 'word-order' ? q.answer.join(' ') : q.answer

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-bold text-zinc-900">اختبار شامل — {story.titleAr}</h1>
      <p className="mt-2 leading-8 text-zinc-500">أسئلة متنوعة من جمل هذه القصة وكلماتها فقط: أكمل الفراغ، اختر الترجمة الصحيحة، رتّب الكلمات، واستمع واختر ما سمعته. الاسترجاع من الذاكرة هو ما يحوّل المعرفة إلى مهارة.</p>
      <div className="mt-8 space-y-4">
        {questions.map((q, i) => {
          const ok = checked && results[i]
          const wrong = checked && !ok
          return (
            <Card key={q.id} className="p-5">
              <p className="mb-3 text-xs font-medium text-teal-700">{QUIZ_TYPE_LABELS[q.type]} · سؤال {i + 1} من {questions.length}</p>
              {renderQuestion(q, i)}
              {checked && (
                <p className={`mt-3 text-sm font-medium ${ok ? 'text-green-700' : 'text-red-600'}`}>
                  {ok ? 'صحيحة' : <>الصحيحة: <span className="en" dir="ltr">{correctLabel(q)}</span></>}
                </p>
              )}
              {checked && renderExplanation(q)}
              {wrong && <span className="sr-only">إجابة غير صحيحة</span>}
            </Card>
          )
        })}
      </div>
      <div className="mt-8">
        {!checked
          ? <Button className="w-full py-3" onClick={onCheck}>صحّح إجاباتي</Button>
          : <>
            <Progress value={(score / Math.max(1, questions.length)) * 100} />
            <p className="mt-3 text-center font-medium text-zinc-900">نتيجتك: {score} من {questions.length} — وحصلت على {awardedXp} XP</p>
            {alreadyCounted && <p className="mt-1 text-center text-sm text-zinc-500">أُحتسبت نقاط هذه المحاولة اليوم — إعادة المحاولة الآن للتدريب وتثبيت الذاكرة فقط.</p>}
            <div className="mx-auto mt-5 max-w-md space-y-2">
              <p className="text-center text-sm font-semibold text-zinc-800">دقّتك في هذه المحاولة حسب نوع السؤال</p>
              {summary.map(([type, s]) => (
                <div key={type} className="flex items-center justify-between gap-3 text-sm text-zinc-600">
                  <span>{QUIZ_TYPE_LABELS[type]}</span>
                  <span className="en font-medium text-zinc-800" dir="ltr">{s.c}/{s.a} · {Math.round((s.c / Math.max(1, s.a)) * 100)}%</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-center gap-3">
              <Button variant="outline" onClick={reset}>حاول مجددًا</Button>
              <Link to="/stories"><Button>قصص أخرى</Button></Link>
            </div>
          </>}
      </div>
    </div>
  )
}
