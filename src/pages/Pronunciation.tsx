import { useState } from 'react'
import { MINIMAL_PAIRS, type MinimalPair } from '../data/content'
import { localDay, pronXpAvailable, speak, useProgress, withXp } from '../lib/store'
import { Card } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'

const ROUNDS = 5
interface ListenSession {
  pairKey: string
  round: number
  target: 'a' | 'b'
  picked: string | null
  correct: number
  awarded: number[]
  done: boolean
}

export default function Pronunciation() {
  const { progress, update } = useProgress()
  const [self, setSelf] = useState<Record<string, string>>({})
  const [session, setSession] = useState<ListenSession | null>(null)

  const wordOf = (p: MinimalPair, side: 'a' | 'b') => (side === 'a' ? p.a : p.b)

  const startSession = (p: MinimalPair) => {
    const key = `${p.a}-${p.b}`
    const target = Math.random() < 0.5 ? 'a' : 'b'
    setSession({ pairKey: key, round: 0, target, picked: null, correct: 0, awarded: [], done: false })
    speak(wordOf(p, target), 0.85)
  }
  const pick = (p: MinimalPair, word: string) => {
    if (!session || session.done || session.picked) return
    const isCorrect = word === wordOf(p, session.target)
    // Anti-farming cap: listening XP is earnable once per pair per day. The
    // day is claimed on the FIRST award, so restarting the session (which
    // used to reset the award tracker) earns nothing more today.
    const today = localDay()
    const firstAward = isCorrect && !session.awarded.includes(session.round) && pronXpAvailable(progress, session.pairKey, today)
    if (firstAward) {
      update(pr => withXp({ ...pr, pronAwarded: { ...pr.pronAwarded, [session.pairKey]: today } }, 2, 'listen'))
    }
    setSession({
      ...session,
      picked: word,
      correct: session.correct + (isCorrect ? 1 : 0),
      awarded: firstAward ? [...session.awarded, session.round] : session.awarded,
    })
  }
  const nextRound = (p: MinimalPair) => {
    if (!session) return
    if (session.round + 1 >= ROUNDS) { setSession({ ...session, done: true }); return }
    const target = Math.random() < 0.5 ? 'a' : 'b'
    setSession({ ...session, round: session.round + 1, target, picked: null })
    speak(wordOf(p, target), 0.85)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="text-[.72rem] font-bold uppercase tracking-[.14em]" style={{ color: 'var(--violet)' }} dir="ltr">Pronunciation corner</p>
      <h1 className="display-ar mt-2 text-3xl sm:text-4xl">ركن النطق والأصوات الصعبة</h1>
      <p className="mt-3 leading-8 text-zinc-500">
        تدريب استماع ونطق باستخدام تشغيل الصوت في متصفحك: استمع للكلمتين، قارن الفرق، ثم ردّد بصوتك وقيّم نفسك بصراحة — واختبر سمعك فعليًا في تمييز الكلمة المنطوقة.
      </p>
      <div className="cat-violet cat-card mt-4 rounded-xl p-4 text-sm leading-7 text-zinc-700" role="note">
        تنبيه صادق: هذا <strong>تدريب تشغيل وترديد</strong> وليس تقييم نطق بالذكاء الاصطناعي — لا توجد درجات آلية لنطقك هنا، لأن التقييم الحقيقي للنطق يتطلب خدمة متخصصة مدفوعة، وهذا المشروع مجاني بالكامل. اختبار «اختبر سمعك» يقيس تمييزك السمعي فقط.
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {MINIMAL_PAIRS.map((p, i) => {
          const key = `${p.a}-${p.b}`
          const sess = session && session.pairKey === key ? session : null
          const heard = sess && sess.picked ? wordOf(p, sess.target) : null
          return (
            <Card key={key} className="p-6">
              <Badge>{p.focus}</Badge>
              <p className="mt-2 text-sm leading-7 text-zinc-500">{p.focusAr}</p>
              <div className="mt-4 grid grid-cols-2 gap-3" dir="ltr">
                {[{ w: p.a, ar: p.aAr }, { w: p.b, ar: p.bAr }].map(x => (
                  <button key={x.w} onClick={() => speak(x.w, 0.85)} className="rounded-lg border border-zinc-200 p-3 text-left transition hover:border-zinc-400">
                    <span className="en block text-lg font-semibold text-zinc-900">{x.w}</span>
                    <span className="mt-1 block text-sm text-zinc-500" dir="rtl">{x.ar}</span>
                    <span className="mt-2 block text-xs text-zinc-400">اضغط للاستماع</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <span className="text-sm text-zinc-500">تقييمي لنفسي بعد الترديد:</span>
                {['أحتاج تدريبًا', 'جيد'].map(v => (
                  <Button key={v} variant={self[key] === v ? 'default' : 'outline'} className="px-3 py-1.5 text-xs"
                    onClick={() => setSelf(s => ({ ...s, [key]: v }))}>{v}</Button>
                ))}
                <span className="sr-only">زوج {i + 1}</span>
              </div>

              <div className="mt-5 border-t border-zinc-100 pt-4">
                {!sess ? (
                  <Button variant="secondary" onClick={() => startSession(p)}>اختبر سمعك — {ROUNDS} جولات</Button>
                ) : sess.done ? (
                  <div className="text-center">
                    <p className="font-medium text-zinc-900">نتيجة اختبار السمع: {sess.correct} من {ROUNDS}</p>
                    <p className="mt-1 text-sm text-zinc-500">{sess.correct >= 4 ? 'تمييز سمعي ممتاز لهذا الزوج.' : 'أعد الاستماع للكلمتين أعلاه وقارن الفرق، ثم حاول مجددًا.'}</p>
                    <Button className="mt-3" variant="outline" onClick={() => startSession(p)}>إعادة الاختبار</Button>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-zinc-700">الجولة {sess.round + 1} من {ROUNDS} — أي كلمة سمعت؟</p>
                      <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => speak(wordOf(p, sess.target), 0.85)}>إعادة الاستماع</Button>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3" dir="ltr">
                      {[p.a, p.b].map(w => {
                        const isPicked = sess.picked === w
                        const isTarget = heard === w
                        return (
                          <button key={w} disabled={Boolean(sess.picked)} onClick={() => pick(p, w)}
                            className={`en rounded-lg border p-3 text-lg font-semibold transition ${sess.picked ? (isTarget ? 'border-green-500 bg-green-50 text-green-800' : isPicked ? 'border-red-400 bg-red-50 text-red-700' : 'border-zinc-200 text-zinc-400') : 'border-zinc-200 text-zinc-900 hover:border-zinc-400'}`}>
                            {w}
                          </button>
                        )
                      })}
                    </div>
                    {sess.picked && (
                      <div className="mt-3 flex items-center justify-between">
                        <p className={`text-sm font-medium ${sess.picked === heard ? 'text-green-700' : 'text-red-600'}`}>
                          {sess.picked === heard ? (sess.awarded.includes(sess.round) ? 'صحيح — أحسنت (+2 XP)' : 'صحيح — أحسنت (نقاط هذا الزوج تُحتسب مرة واحدة يوميًا)') : <>لم تكن تلك — الكلمة المنطوقة كانت <span className="en" dir="ltr">{heard}</span></>}
                        </p>
                        <Button onClick={() => nextRound(p)}>{sess.round + 1 >= ROUNDS ? 'عرض النتيجة' : 'الجولة التالية'}</Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
