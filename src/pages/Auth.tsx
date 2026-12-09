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
function useForm() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [error, setError] = useState(''); const [info, setInfo] = useState(''); const [busy, setBusy] = useState(false)
  return { email, setEmail, password, setPassword, error, setError, info, setInfo, busy, setBusy }
}

export function Login() {
  const { signIn, signInGoogle, configured, user } = useAuth()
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
      <Button variant="outline" className="mt-3 w-full py-2.5" disabled={!configured} onClick={async () => { const err = await signInGoogle(); if (err) f.setError(err) }}>المتابعة بحساب Google</Button>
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
