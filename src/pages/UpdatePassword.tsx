import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Shell } from './Auth'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

/**
 * Password-recovery landing page. The recovery email links here; Supabase
 * turns the link into a live session (PASSWORD_RECOVERY), so the visitor can
 * set a new password with updateUser and continue signed in. Landing here
 * without such a session means the link expired or was already used — that
 * case gets an honest error and a path to request a fresh link.
 */
export default function UpdatePassword() {
  const { configured } = useAuth()
  const nav = useNavigate()
  const [checked, setChecked] = useState(false)
  const [hasSession, setHasSession] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!supabase) { setChecked(true); return }
    let cancelled = false
    const mark = (has: boolean) => {
      if (cancelled) return
      if (has) { setHasSession(true); setChecked(true) }
    }
    supabase.auth.getSession().then(({ data }) => mark(Boolean(data.session)))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => mark(Boolean(s)))
    // The recovery tokens in the URL hash are processed asynchronously; give
    // them a short grace period before concluding there is no session.
    const t = setTimeout(() => { if (!cancelled) setChecked(true) }, 1800)
    return () => { cancelled = true; sub.subscription.unsubscribe(); clearTimeout(t) }
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.'); return }
    if (password !== confirm) { setError('كلمتا المرور غير متطابقتين.'); return }
    if (!supabase) return
    setBusy(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (updateError) {
      setError('تعذّر تحديث كلمة المرور. ربما انتهت صلاحية رابط الاسترداد — اطلب رابطًا جديدًا وحاول مرة أخرى.')
      return
    }
    setDone(true)
  }

  if (!configured) {
    return (
      <Shell title="تعيين كلمة مرور جديدة">
        <p className="text-sm leading-7 text-zinc-500">خدمة الحسابات غير مهيأة على هذا النشر، لذا لا يمكن استرداد كلمة المرور حاليًا.</p>
      </Shell>
    )
  }
  if (!checked) {
    return (
      <Shell title="تعيين كلمة مرور جديدة">
        <p className="text-sm text-zinc-500">جارٍ التحقق من رابط الاسترداد…</p>
      </Shell>
    )
  }
  if (!hasSession) {
    return (
      <Shell title="تعيين كلمة مرور جديدة">
        <p className="text-sm leading-7 text-red-600" role="alert">
          رابط الاسترداد هذا غير صالح أو انتهت صلاحيته أو استُخدم من قبل. اطلب رابطًا جديدًا وافتحه فور وصوله.
        </p>
        <p className="mt-5 text-sm text-zinc-500">
          <Link to="/reset" className="font-medium text-zinc-900">طلب رابط استرداد جديد</Link>
          {' · '}
          <Link to="/login" className="font-medium text-zinc-900">عودة للدخول</Link>
        </p>
      </Shell>
    )
  }
  if (done) {
    return (
      <Shell title="تعيين كلمة مرور جديدة">
        <p className="text-sm leading-7 text-green-700" role="status">
          تم تحديث كلمة مرورك بنجاح، وأنت مسجّل الدخول الآن بحسابك.
        </p>
        <Button className="mt-4 w-full py-2.5" onClick={() => nav('/dashboard')}>المتابعة إلى لوحة تعلّمي</Button>
      </Shell>
    )
  }
  return (
    <Shell title="تعيين كلمة مرور جديدة">
      <form onSubmit={submit} className="space-y-3">
        <Input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور الجديدة (٨ أحرف على الأقل)" dir="ltr" aria-label="كلمة المرور الجديدة" />
        <Input type="password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور الجديدة" dir="ltr" aria-label="تأكيد كلمة المرور الجديدة" />
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <Button type="submit" className="w-full py-2.5" disabled={busy}>{busy ? 'جارٍ التحديث…' : 'تحديث كلمة المرور'}</Button>
      </form>
      <p className="mt-5 text-sm text-zinc-500"><Link to="/login" className="font-medium text-zinc-900">عودة للدخول</Link></p>
    </Shell>
  )
}
