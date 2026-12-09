import { Link, useNavigate } from 'react-router-dom'
import { Logo, Reveal } from '../components/shared'
import { HeroArt3D, LettersDecor } from '../components/art'
import { Button } from '../components/ui/button'
import { useAuth } from '../lib/auth'
import { WELCOMED_KEY } from '../lib/store'

const markWelcomed = () => { try { localStorage.setItem(WELCOMED_KEY, '1') } catch { /* private mode */ } }

/**
 * First-visit welcome screen: brand, the Living Letters hero art, and three
 * honest doors — start learning (guests welcome), sign in, or create an
 * account. Shown once per device to signed-out visitors (see App's gate).
 */
export default function Welcome() {
  const { user } = useAuth()
  const nav = useNavigate()
  const start = () => { markWelcomed(); nav('/onboarding') }
  const skip = () => { markWelcomed(); nav('/') }
  return (
    <div className="relative overflow-hidden">
      <LettersDecor letters="AB" />
      <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-12 text-center sm:px-6 sm:pt-16">
        <Reveal><div className="flex justify-center"><Logo size={46} /></div></Reveal>
        <Reveal delay={80}><HeroArt3D className="mx-auto mt-6 w-full max-w-md" /></Reveal>
        <Reveal delay={160}>
          <h1 className="display-ar mt-4 text-4xl leading-snug sm:text-5xl">تعلّم الإنجليزية…<br />سطرًا بسطر</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-9 text-zinc-500">
            قصص وحوارات حقيقية تكتبها بيدك سطرًا سطرًا: تستمع، تفهم بالعربية، وتكتب الإنجليزية بتصحيح فوري — ثم تعود كلماتك إليك بمراجعة ذكية قبل أن تنساها.
          </p>
        </Reveal>
        <Reveal delay={240}>
          <div className="mt-8 flex flex-col items-center gap-3">
            <Button onClick={start} className="w-full px-10 py-3.5 text-base sm:w-auto">ابدأ التعلّم</Button>
            {user
              ? <Link to="/dashboard" onClick={markWelcomed}><Button variant="outline" className="px-8 py-3">متابعة إلى لوحتي</Button></Link>
              : <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/login" onClick={markWelcomed}><Button variant="outline" className="px-7 py-3">تسجيل الدخول</Button></Link>
                  <Link to="/register" onClick={markWelcomed}><Button variant="secondary" className="px-7 py-3">إنشاء حساب</Button></Link>
                </div>}
          </div>
          <p className="mt-5 text-sm leading-7 text-zinc-500">
            البدء مجاني وبلا حساب — تقدّمك يُحفظ على جهازك، والحساب يحفظه لك على كل أجهزتك.
            <button onClick={skip} className="mx-1 font-semibold text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">تخطَّ إلى المحتوى</button>
          </p>
        </Reveal>
      </div>
    </div>
  )
}
