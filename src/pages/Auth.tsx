import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { GOOGLE_ERROR_KEY } from '../lib/google'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card } from '../components/ui/card'
import { Logo, NotConfigured } from '../components/shared'

export function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const { configured } = useAuth()
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="mb-8 flex justify-center"><Logo /></div>
      <Card className="p-7">
        <h1 className="text-xl font-bold text-zinc-900">{title}</h1>
        <div className="mt-4">{!configured && <NotConfigured />}</div>
        <div className="mt-2">{children}</div>
      </Card>
    </div>
  )
}
/** Official Google "G" logo (multicolour SVG) — the only artwork on the button. */
export function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.58v2.97h3.88c2.28-2.1 3.57-5.2 3.57-8.74z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-2.97c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.96H1.28v3.07A11.99 11.99 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.31A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.58.38-2.31V6.62H1.28a12 12 0 0 0 0 10.76l4.01-3.07z" />
      <path fill="#EA4335" d="M12 4.73c1.76 0 3.35.61 4.6 1.8l3.44-3.44A11.98 11.98 0 0 0 12 0 11.99 11.99 0 0 0 1.28 6.62l4.01 3.07C6.23 6.84 8.88 4.73 12 4.73z" />
    </svg>
  )
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 py-1" aria-hidden="true">
      <span className="h-px flex-1 bg-zinc-200" />
      <span className="text-xs font-medium text-zinc-400">أو</span>
      <span className="h-px flex-1 bg-zinc-200" />
    </div>
  )
}

/**
 * The one Google button for both auth pages: same official logo, same label,
 * same signInGoogle flow (direct id_token via Supabase). Google creates the
 * account automatically on first use, so the button serves sign-in and
 * registration identically — no separate registration path exists or is needed.
 */
export function GoogleButton({ onError }: { onError: (msg: string) => void }) {
  const { signInGoogle, configured } = useAuth()
  return (
    <Button variant="outline" className="w-full py-2.5" disabled={!configured}
      onClick={async () => { const err = await signInGoogle(); if (err) onError(err) }}>
      <GoogleLogo />
      المتابعة باستخدام Google
    </Button>
  )
}

function useForm() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [error, setError] = useState(''); const [info, setInfo] = useState(''); const [busy, setBusy] = useState(false)
  return { email, setEmail, password, setPassword, error, setError, info, setInfo, busy, setBusy }
}

export function Login() {
  const { signIn, configured, user } = useAuth()
  const f = useForm(); const nav = useNavigate(); const loc = useLocation()
  // Protected routes send guests here with their intended destination in
  // router state; honour it instead of always landing on the dashboard.
  const from = (loc.state as { from?: string } | null)?.from
  const dest = from && from !== '/login' ? from : '/dashboard'
  useEffect(() => {
    const msg = sessionStorage.getItem(GOOGLE_ERROR_KEY)
    if (msg) { sessionStorage.removeItem(GOOGLE_ERROR_KEY); f.setError(msg) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // A completed Google round-trip lands back on this page already signed in.
  useEffect(() => { if (user) nav(dest, { replace: true }) }, [user]) // eslint-disable-line
  const submit = async (e: FormEvent) => {
    e.preventDefault(); f.setBusy(true); f.setError('')
    const err = await signIn(f.email, f.password)
    f.setBusy(false)
    if (err) f.setError(err); else nav(dest)
  }
  return (
    <Shell title="تسجيل الدخول">
      <form onSubmit={submit} className="space-y-3">
        <Input type="email" required value={f.email} onChange={e => f.setEmail(e.target.value)} placeholder="البريد الإلكتروني" dir="ltr" aria-label="البريد الإلكتروني" />
        <Input type="password" required value={f.password} onChange={e => f.setPassword(e.target.value)} placeholder="كلمة المرور" dir="ltr" aria-label="كلمة المرور" />
        {f.error && <p className="text-sm text-red-600" role="alert">{f.error}</p>}
        <Button type="submit" className="w-full py-2.5" disabled={f.busy || !configured}>{f.busy ? 'جارٍ الدخول…' : 'دخول'}</Button>
      </form>
      <div className="mt-4"><OrDivider /></div>
      <div className="mt-3"><GoogleButton onError={f.setError} /></div>
      <div className="mt-5 flex justify-between text-sm text-zinc-500">
        <Link to="/register" className="font-medium text-zinc-900">حساب جديد</Link>
        <Link to="/reset" className="hover:text-zinc-900">نسيت كلمة المرور؟</Link>
      </div>
    </Shell>
  )
}

export function Register() {
  const { signUp, configured } = useAuth()
  const f = useForm()
  const submit = async (e: FormEvent) => {
    e.preventDefault(); f.setBusy(true); f.setError(''); f.setInfo('')
    const err = await signUp(f.email, f.password)
    f.setBusy(false)
    if (err) f.setError(err)
    else f.setInfo('تم إنشاء الحساب. إذا فعّلت تأكيد البريد في Supabase، افتح بريدك واضغط رابط التأكيد، ثم سجّل دخولك. تقدمك كزائر سيُزامَن تلقائيًا بعد الدخول.')
  }
  return (
    <Shell title="إنشاء حساب">
      <form onSubmit={submit} className="space-y-3">
        <Input type="email" required value={f.email} onChange={e => f.setEmail(e.target.value)} placeholder="البريد الإلكتروني" dir="ltr" aria-label="البريد الإلكتروني" />
        <Input type="password" required minLength={6} value={f.password} onChange={e => f.setPassword(e.target.value)} placeholder="كلمة المرور (٦ أحرف على الأقل)" dir="ltr" aria-label="كلمة المرور" />
        {f.error && <p className="text-sm text-red-600" role="alert">{f.error}</p>}
        {f.info && <p className="text-sm leading-7 text-green-700">{f.info}</p>}
        <Button type="submit" className="w-full py-2.5" disabled={f.busy || !configured}>{f.busy ? 'جارٍ الإنشاء…' : 'إنشاء الحساب'}</Button>
      </form>
      <div className="mt-4"><OrDivider /></div>
      <div className="mt-3"><GoogleButton onError={f.setError} /></div>
      <p className="mt-3 text-center text-xs leading-6 text-zinc-400">الدخول بحساب Google يُنشئ حسابك تلقائيًا عند أول استخدام — لا خطوة إضافية.</p>
      <p className="mt-5 text-sm text-zinc-500">لديك حساب؟ <Link to="/login" className="font-medium text-zinc-900">سجّل دخولك</Link></p>
    </Shell>
  )
}

export function Reset() {
  const { resetPassword, configured } = useAuth()
  const f = useForm()
  const submit = async (e: FormEvent) => {
    e.preventDefault(); f.setBusy(true); f.setError(''); f.setInfo('')
    const err = await resetPassword(f.email)
    f.setBusy(false)
    if (err) f.setError(err); else f.setInfo('أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك (إن كان مسجلًا).')
  }
  return (
    <Shell title="إعادة تعيين كلمة المرور">
      <form onSubmit={submit} className="space-y-3">
        <Input type="email" required value={f.email} onChange={e => f.setEmail(e.target.value)} placeholder="البريد الإلكتروني" dir="ltr" aria-label="البريد الإلكتروني" />
        {f.error && <p className="text-sm text-red-600" role="alert">{f.error}</p>}
        {f.info && <p className="text-sm leading-7 text-green-700">{f.info}</p>}
        <Button type="submit" className="w-full py-2.5" disabled={f.busy || !configured}>{f.busy ? 'جارٍ الإرسال…' : 'أرسل رابط إعادة التعيين'}</Button>
      </form>
      <p className="mt-5 text-sm text-zinc-500"><Link to="/login" className="font-medium text-zinc-900">عودة للدخول</Link></p>
    </Shell>
  )
}
