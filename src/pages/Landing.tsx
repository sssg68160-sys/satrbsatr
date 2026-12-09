import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Magnetic, Reveal } from '../components/shared'
import { ParallaxScene, SectionHead } from '../components/editorial'
import { HeroArt3D, IconBook, IconCards, IconChat, IconMic, IconTarget } from '../components/art'
import { DailyChallengeCard, WordOfDayCard } from '../components/daily-cards'
import { STORIES } from '../data/content'
import { speak } from '../lib/store'

const FEATURES = [
  { to: '/vocabulary', cat: 'cat-teal', icon: <IconBook />, t: 'كلماتي', d: 'قاموسك الشخصي: 215 كلمة بترجمتها ونطقها وسياقها من القصص، تحفظ منها ما تشاء.' },
  { to: '/review', cat: 'cat-sky', icon: <IconCards />, t: 'المراجعة الذكية', d: 'تكرار متباعد بجدولة حقيقية يعيد كلماتك إليك في الموعد الذي يسبق نسيانها.' },
  { to: '/challenge', cat: 'cat-rose', icon: <IconTarget />, t: 'تحدي اليوم', d: 'تمرين قصير جديد كل يوم — ترتيب جملة أو إكمال كلمة أو تمييز سمعي — من محتوى الموقع نفسه.' },
  { to: '/pronunciation', cat: 'cat-violet', icon: <IconMic />, t: 'ركن النطق', d: 'أزواج صوتية يخلط بينها العرب كثيرًا، مع اختبار سمع من خمس جولات لكل زوج.' },
  { to: '/stories', cat: 'cat-amber', icon: <IconChat />, t: 'قصص وحوارات', d: '12 قصة وحوارًا من مواقف الحياة اليومية، مدرّجة من A1 إلى B1.' },
]

const JOURNEY = [
  { en: 'Listen', ar: 'استمع', d: 'تسمع السطر بصوت واضح وبسرعتين، قبل أن تراه مكتوبًا إن أردت.' },
  { en: 'Understand', ar: 'افهم', d: 'المعنى بالعربية أولًا، مع ملاحظة لغوية عن خطأ شائع عند العرب.' },
  { en: 'Practice', ar: 'تدرّب', d: 'كتابة حرفًا بحرف بتصحيح فوري، وأوضاع إملاء واستماع وكتابة.' },
  { en: 'Recall', ar: 'تذكّر', d: 'اختبار فراغات بعد كل قصة يستدعي الكلمات من ذاكرتك لا من الشاشة.' },
  { en: 'Apply', ar: 'طبّق', d: 'كلماتك المحفوظة تعود إليك داخل سطور ومواقف جديدة.' },
  { en: 'Review', ar: 'راجع', d: 'تكرار متباعد مجدول على منحنى النسيان، قبل أن تفقد الكلمة.' },
]
const WHY = [
  { t: 'مدخلات مفهومة (i+1)', d: 'قصص مدرّجة من A1 إلى B1 تفهم معظمها، والتحدي فيها بقدر خطوة واحدة فوق مستواك — فلا ملل ولا إحباط.' },
  { t: 'استرجاع نشط لا قراءة صامتة', d: 'الكتابة من الذاكرة مع تصحيح فوري لكل حرف تبني اللغة أعمق بكثير من إعادة القراءة وحدها.' },
  { t: 'تكرار متباعد بجدولة حقيقية', d: 'كلماتك المحفوظة تعود إليك في موعد محسوب قبل أن تنساها، وتتباعد كلما أتقنتها.' },
  { t: 'تنبيه مخصص لأخطاء العرب', d: 'ملاحظة عربية في كل سطر لأخطاء شائعة: أدوات التعريف، و p/b، و v/f، و s الغائب في الغائب المفرد.' },
]

const DEMO_STORY = STORIES[0]
const DEMO_LINE = DEMO_STORY.lines[4]

function DemoStrip() {
  const [typed, setTyped] = useState('')
  const target = DEMO_LINE.en
  const done = typed === target
  const correct = useMemo(() => [...typed].filter((c, i) => c === target[i]).length, [typed, target])
  return (
    <div className="mx-auto mt-14 max-w-3xl border-y border-zinc-200 py-8 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow" dir="ltr">Live demo — جرّب الآن</p>
        <span className="text-sm text-zinc-500">من قصة «{DEMO_STORY.titleAr}» · مستوى {DEMO_STORY.level}</span>
      </div>
      <p className="mt-5 text-lg leading-9 text-zinc-700">{DEMO_LINE.ar}</p>
      <div className="mt-3 flex items-start gap-3">
        <button type="button" onClick={() => speak(target, 0.9)} aria-label="استمع إلى الجملة"
          className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition hover:bg-zinc-700">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
        </button>
        <p className="en text-xl leading-9 sm:text-2xl sm:leading-10" dir="ltr" aria-hidden="true">
          {target.split('').map((ch, i) => (
            <span key={i} className={i < typed.length ? (typed[i] === ch ? 'char char-correct' : 'char char-wrong') : 'text-zinc-500'}>{ch === ' ' ? '\u00A0' : ch}</span>
          ))}
        </p>
      </div>
      <label className="sr-only" htmlFor="demo-type">اكتب الجملة الإنجليزية هنا</label>
      <input id="demo-type" dir="ltr" value={typed} maxLength={target.length} autoComplete="off" spellCheck={false}
        onChange={e => setTyped(e.target.value)}
        placeholder="Type the sentence here…"
        className="en mt-4 w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-left text-base placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className={done ? 'font-semibold text-green-700' : 'text-zinc-500'}>
          {done ? 'أحسنت — كتبت السطر كاملًا بلا أخطاء تقريبًا. هكذا يعمل كل سطر في الموقع.' : `اكتب الجملة حرفًا بحرف ولاحظ التصحيح الفوري · صحيحة حتى الآن: ${correct}`}
        </span>
        <Link to={`/practice/${DEMO_STORY.id}`} className="font-semibold text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">افتح القصة كاملة</Link>
      </div>
    </div>
  )
}

export default function Landing() {
  return (
    <div>
      <section className="relative overflow-hidden">
        <ParallaxScene />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
          <div className="max-w-3xl">
            <Reveal><p className="eyebrow" dir="ltr">Arabic → English only</p></Reveal>
            <Reveal delay={90}>
              <h1 className="display-ar mt-5 text-5xl sm:text-6xl lg:text-7xl">
                تعلّم الإنجليزية<br />سطرًا واحدًا<br />في كل مرة
              </h1>
            </Reveal>
            <Reveal delay={180}>
              <p className="mt-6 max-w-xl text-lg leading-9 text-zinc-500">
                قصص وحوارات حقيقية مقسّمة إلى سطور قصيرة: تستمع، تفهم المعنى بالعربية، ثم تكتب الإنجليزية حرفًا بحرف. عشر دقائق هادئة في اليوم تكفي.
              </p>
            </Reveal>
            <Reveal delay={270}>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Magnetic><Link to="/stories"><Button className="px-7 py-3 text-base">ابدأ أول قصة</Button></Link></Magnetic>
                <Link to="/dashboard"><Button variant="outline" className="px-7 py-3 text-base">لوحة تعلّمي</Button></Link>
              </div>
              <p className="mt-4 text-sm text-zinc-500">بدون تسجيل للبدء — تقدم الزائر يُحفظ على جهازه</p>
            </Reveal>
          </div>
          <Reveal delay={150}><HeroArt3D className="mx-auto w-full max-w-md lg:max-w-lg" /></Reveal>
          </div>
          <Reveal delay={200}><DemoStrip /></Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal><SectionHead eyebrow="The learning loop" title="رحلة كل سطر: ست خطوات" lead="ليس التعلّم هنا نسخًا من الشاشة. كل سطر يمرّ بدورة كاملة من الاستماع إلى المراجعة المجدولة." /></Reveal>
        <Reveal delay={100}>
          <div className="journey mt-12">
            <div className="journey-track" aria-hidden="true" />
            <ol className="grid gap-10 lg:grid-cols-6 lg:gap-4">
              {JOURNEY.map((s, i) => (
                <li key={s.en} className="journey-step flex gap-4 lg:flex-col lg:gap-0">
                  <div className="journey-node" dir="ltr">{String(i + 1).padStart(2, '0')}</div>
                  <div className="lg:mt-5">
                    <h3 className="font-bold text-zinc-900">{s.ar} <span className="en text-xs font-semibold uppercase tracking-widest text-zinc-500" dir="ltr">{s.en}</span></h3>
                    <p className="mt-1.5 text-sm leading-7 text-zinc-500">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Reveal><SectionHead eyebrow="All your tools" title="كل أدوات تعلّمك في مكان واحد" lead="منصة واحدة متكاملة: قصص تكتبها، وكلمات تحفظها وتراجعها بذكاء، وتحدٍّ يومي، وركن نطق — وكلها من المحتوى نفسه." /></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.to} delay={i * 60}>
              <Link to={f.to} className={`cat-card ${f.cat} group block h-full rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:shadow-md`}>
                <span className="cat-text inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/80">{f.icon}</span>
                <h3 className="mt-3.5 text-lg font-bold text-zinc-900">{f.t}</h3>
                <p className="mt-1.5 text-sm leading-7 text-zinc-600">{f.d}</p>
                <span className="mt-3 inline-block text-sm font-bold text-zinc-800 underline decoration-zinc-300 underline-offset-4 group-hover:decoration-zinc-900">افتح القسم</span>
              </Link>
            </Reveal>
          ))}
          <Reveal delay={300}>
            <div className="flex h-full flex-col justify-center rounded-2xl border border-dashed border-zinc-300 p-5">
              <h3 className="text-lg font-bold text-zinc-900">جديد هنا؟</h3>
              <p className="mt-1.5 text-sm leading-7 text-zinc-600">خصّص تجربتك بخمسة أسئلة سريعة، أو ابدأ فورًا كزائر — بلا حساب.</p>
              <Link to="/onboarding" className="mt-3 text-sm font-bold text-teal-800 underline decoration-teal-300 underline-offset-4 hover:decoration-teal-700">ابدأ التخصيص</Link>
            </div>
          </Reveal>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Reveal><WordOfDayCard /></Reveal>
          <Reveal delay={80}><DailyChallengeCard /></Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHead eyebrow="From the library" title="ابدأ من مكتبة صغيرة وصادقة" lead="ست قصص وحوارات أصلية مكتوبة لهذا الموقع، كل سطر فيها مشروح الكلمات ومصحوب بملاحظة لغوية." />
            <Link to="/stories" className="font-semibold text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">كل المكتبة</Link>
          </div>
        </Reveal>
        <div className="mt-8 border-t border-zinc-200">
          {STORIES.slice(0, 4).map((s, i) => (
            <Reveal key={s.id} delay={i * 50}>
              <Link to={`/practice/${s.id}`} className="editorial-row group grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-zinc-200 py-5 sm:gap-6">
                <span className="index-num text-4xl sm:text-5xl" dir="ltr">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="en block text-left text-lg font-semibold text-zinc-900" dir="ltr">{s.titleEn}</span>
                  <span className="mt-0.5 block font-medium text-zinc-600">{s.titleAr}</span>
                </span>
                <span className="text-left text-sm text-zinc-500">
                  <span className="en font-bold text-zinc-900" dir="ltr">{s.level}</span> · {s.lines.length} سطرًا · {s.minutes} دقائق
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal><SectionHead eyebrow="Why it works" title="مبني على ما يثبته البحث" /></Reveal>
        <div className="mt-6">
          {WHY.map((x, i) => (
            <Reveal key={x.t} delay={i * 40}>
              <div className={`grid gap-2 border-t border-zinc-200 py-8 sm:grid-cols-[auto_1fr] sm:gap-8 ${i % 2 === 1 ? 'lg:ps-32' : ''}`}>
                <span className="index-num text-5xl sm:text-6xl" dir="ltr" style={{ color: '#d4d4d8' }}>{String(i + 1).padStart(2, '0')}</span>
                <div className="max-w-2xl">
                  <h3 className="text-xl font-bold text-zinc-900">{x.t}</h3>
                  <p className="mt-2 leading-8 text-zinc-500">{x.d}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <Reveal>
            <h2 className="display-ar text-3xl sm:text-5xl">أول سطر ينتظرك</h2>
            <p className="mx-auto mt-4 max-w-md leading-8 text-zinc-500">اختر قصة بمستواك واكتب سطرها الأول — ستندهش كم تعرف <span className="en" dir="ltr">already</span>.</p>
            <Link to="/stories"><Button className="mt-7 px-7 py-3 text-base">تصفح القصص</Button></Link>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
