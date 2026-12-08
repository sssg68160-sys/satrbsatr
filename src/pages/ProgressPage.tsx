import { STORIES } from '../data/content'
import { accuracy, wpm } from '../lib/calc'
import { evaluateAchievements } from '../lib/achievements'
import { useProgress } from '../lib/store'
import { Progress as ProgressBar } from '../components/ui/progress'
import { Reveal } from '../components/shared'
import { SectionHead } from '../components/editorial'

export default function ProgressPage() {
  const { progress } = useProgress()
  const doneCount = STORIES.filter(s => progress.completed[s.id]).length
  const due = Object.values(progress.saved).filter(s => s.srs.dueAt <= Date.now()).length
  const mastered = Object.values(progress.saved).filter(s => s.srs.intervalDays >= 6).length
  // Daily bars show the exact counted lines recorded for each day. Line XP
  // is accuracy-scaled and XP also comes from quizzes/reviews/bonuses, so
  // lines are NEVER derived from XP. Days recorded before exact line
  // tracking existed carry no line count and show no number.
  const days = progress.history.slice(-14)
  const maxLines = Math.max(1, ...days.map(h => h.lines ?? 0))

  const aggregates = [
    { label: 'الدقة الكلية', value: `${accuracy(progress.correctChars, progress.totalChars)}%`, note: 'من كل حرف كتبته' },
    { label: 'السرعة المتوسطة', value: wpm(progress.correctChars, progress.elapsedMs), note: 'كلمة / دقيقة، متوسط كلي' },
    { label: 'سطور كتبتها', value: progress.linesTyped, note: 'منذ بدايتك على هذا الجهاز' },
    { label: 'أيام متتالية', value: progress.streak, note: 'سلسلة التزامك الحالية' },
    { label: 'كلمات أتقنتها', value: mastered, note: `من ${Object.keys(progress.saved).length} محفوظة · ${due} مستحقة الآن` },
    { label: 'قصص مكتملة', value: `${doneCount}/${STORIES.length}`, note: 'من مكتبة الموقع' },
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SectionHead eyebrow="Analytics" title="تقدمي" lead="أرقام صادقة من نشاطك الفعلي: مجاميع كلية ونشاط يومي مسجل، بلا رسوم مزيّفة." />

      <Reveal>
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 border-y border-zinc-200 py-8 sm:grid-cols-3">
          {aggregates.map(a => (
            <div key={a.label}>
              <dd className="en text-3xl font-extrabold text-zinc-900 sm:text-4xl" dir="ltr">{a.value}</dd>
              <dt className="mt-1.5 font-medium text-zinc-900">{a.label}</dt>
              <p className="mt-0.5 text-sm text-zinc-500">{a.note}</p>
            </div>
          ))}
        </dl>
      </Reveal>

      <Reveal>
        <section className="mt-10" aria-label="النشاط اليومي">
          <h2 className="text-xl font-bold text-zinc-900">نشاطك اليومي — سطور كتبتها</h2>
          {days.length === 0
            ? <p className="mt-3 leading-8 text-zinc-500">لا نشاط مسجل بعد — اكتب أول سطر وسيبدأ رسمك هنا من يومك الأول.</p>
            : <svg viewBox="0 0 320 130" className="mt-4 w-full" role="img" aria-label="رسم بياني لعدد السطور المكتوبة في كل يوم نشاط">
                {days.map((h, i, arr) => {
                  const lines = h.lines ?? 0
                  const bh = Math.max(4, (lines / maxLines) * 88)
                  const bw = 320 / Math.max(1, arr.length)
                  return (
                    <g key={h.day}>
                      <rect x={i * bw + 5} y={104 - bh} width={bw - 10} height={bh} rx="4" fill={i === arr.length - 1 ? '#0f766e' : '#09090b'} />
                      <text x={i * bw + bw / 2} y={100 - bh} textAnchor="middle" fontSize="8" fontWeight="700" fill="#09090b">{h.lines ?? ''}</text>
                      <text x={i * bw + bw / 2} y={118} textAnchor="middle" fontSize="7" fill="#71717a">{h.day.slice(5)}</text>
                    </g>
                  )
                })}
              </svg>}
          <p className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm leading-7 text-zinc-600" role="note">
            ملاحظة صادقة: عدد سطور كل يوم مسجّل فعليًا عند إكمال السطر، ولا يُشتق من نقاط الخبرة (فالنقاط تأتي أيضًا من الاختبارات والمراجعة والمكافآت). الأيام المسجلة قبل بدء التسجيل الدقيق للسطور تظهر دون رقم بدل اختلاق قيمة لها. ولا نعرض «تطور الدقة عبر الزمن» لأن الموقع لا يخزّن دقة كل جلسة على حدة — أرقامك الكلية أعلاه حقيقية ومحسوبة من كل ما كتبته.
          </p>
        </section>
      </Reveal>

      <Reveal>
        <section className="mt-10" aria-label="الإنجازات">
          <h2 className="text-xl font-bold text-zinc-900">إنجازات موثّقة</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">كل إنجاز هنا مرتبط بسجل فعلي في نشاطك — لا يُمنح بمجرد فتح صفحة أو تقييم ذاتي.</p>
          <div className="mt-4 border-t border-zinc-200">
            {evaluateAchievements(progress).map(({ def, earned }) => (
              <div key={def.code} className="flex items-center justify-between gap-4 border-b border-zinc-200 py-3.5 text-sm">
                <span className={earned ? 'font-semibold text-zinc-900' : 'text-zinc-500'}>{def.labelAr}</span>
                <span className={`shrink-0 ${earned ? 'font-semibold text-green-700' : 'text-zinc-400'}`}>{earned ? 'محقّق' : def.hintAr}</span>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mt-10" aria-label="إكمال القصص">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold text-zinc-900">إكمال المكتبة</h2>
            <span className="text-sm font-medium text-zinc-500">{doneCount} من {STORIES.length} قصص وحوارات</span>
          </div>
          <ProgressBar value={(doneCount / STORIES.length) * 100} className="mt-4" />
          <div className="mt-4 border-t border-zinc-200">
            {STORIES.map(s => {
              const at = progress.resume[s.id] ?? 0
              const pct = progress.completed[s.id] ? 100 : Math.round((at / s.lines.length) * 100)
              return (
                <div key={s.id} className="flex items-center justify-between gap-4 border-b border-zinc-200 py-3.5 text-sm">
                  <span className="min-w-0 truncate">{s.titleAr} <span className="en text-zinc-500" dir="ltr">({s.titleEn})</span></span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="hidden w-28 sm:block"><ProgressBar value={pct} className="h-1.5" /></span>
                    <span className={progress.completed[s.id] ? 'font-semibold text-green-700' : 'text-zinc-500'}>
                      {progress.completed[s.id] ? 'مكتملة' : pct > 0 ? `وصلت السطر ${at + 1} من ${s.lines.length}` : 'لم تبدأ'}
                    </span>
                  </span>
                </div>
              )
            })}
          </div>
          <p className="mt-4 text-sm leading-7 text-zinc-500">الدقة معروضة كمجموع كلي فقط، لأن الموقع لا يخزّن دقة كل قصة على حدة — لا نختلق أرقامًا غير مسجلة.</p>
        </section>
      </Reveal>
    </div>
  )
}
