import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { getSyncStatus, startAutoSync, subscribeSyncStatus, type SyncStatus } from '../lib/syncEngine'

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f766e" />
        <path d="M18 24h28M18 33h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M38 47l7-14 3 6 4-3-6 11z" fill="#fcd34d" />
      </svg>
      <span className="leading-tight">
        <span className="block text-base font-bold text-zinc-900">سطر بسطر</span>
        <span className="block text-[11px] font-medium tracking-wide text-zinc-500" dir="ltr">Line by Line</span>
      </span>
    </span>
  )
}

const NAV = [
  { to: '/', label: 'الرئيسية' }, { to: '/dashboard', label: 'لوحتي' },
  { to: '/stories', label: 'القصص' }, { to: '/vocabulary', label: 'كلماتي' },
  { to: '/review', label: 'المراجعة' }, { to: '/challenge', label: 'تحدي اليوم' }, { to: '/pronunciation', label: 'النطق' },
  { to: '/progress', label: 'تقدمي' },
]

const SYNC_LABEL: Record<SyncStatus, string> = {
  idle: '', pending: 'بانتظار المزامنة', syncing: 'جارٍ المزامنة…', synced: 'متزامن', offline: 'غير متصل', failed: 'فشلت المزامنة — إعادة تلقائية',
}
/** Small honest sync-state indicator for signed-in users (header). */
function SyncPill() {
  const { user } = useAuth()
  const [status, setStatus] = useState<SyncStatus>(getSyncStatus())
  useEffect(() => subscribeSyncStatus(setStatus), [])
  if (!user || status === 'idle') return null
  const dot = status === 'synced' ? 'bg-teal-600' : status === 'syncing' ? 'bg-zinc-400 animate-pulse' : status === 'offline' ? 'bg-amber-500' : status === 'pending' ? 'bg-amber-400' : 'bg-red-500'
  return (
    <span className="hidden items-center gap-1.5 text-xs font-medium text-zinc-500 sm:inline-flex" role="status" aria-label={`حالة المزامنة: ${SYNC_LABEL[status]}`}>
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
      {SYNC_LABEL[status]}
    </span>
  )
}

export function Layout() {
  const { user, signOut } = useAuth()
  const loc = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  // Background auto-sync for the signed-in user (login does the full
  // pull-merge-push; this pushes later changes and tracks connectivity).
  useEffect(() => {
    if (!user) return
    return startAutoSync(user.id)
  }, [user?.id]) // eslint-disable-line
  useEffect(() => { setMoreOpen(false) }, [loc.pathname])
  const moreActive = ['/dashboard', '/pronunciation', '/profile'].includes(loc.pathname)
  return (
    <div className="min-h-screen bg-white text-zinc-950">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="Line by Line"><Logo /></Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
            {NAV.slice(1).map(n => <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>{n.label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-3">
            <SyncPill />
            {user
              ? <><Link to="/profile" className="hidden text-sm font-medium text-zinc-600 hover:text-zinc-900 sm:block">{user.email}</Link><button onClick={signOut} className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium hover:bg-zinc-50">خروج</button></>
              : <><Link to="/login" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 sm:block">تسجيل الدخول</Link><Link to="/register" className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 active:scale-[.98]">إنشاء حساب</Link></>}
          </div>
        </div>
      </header>
      <main className="pb-24 lg:pb-10"><Outlet /></main>
      <footer className="hidden border-t border-zinc-200 py-6 lg:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
          <p className="text-sm text-zinc-500">سطر بسطر — تعلّم الإنجليزية بكتابة القصص</p>
          <Link to="/privacy" className="text-sm font-medium text-zinc-500 hover:text-zinc-900">سياسة الخصوصية</Link>
        </div>
      </footer>
      {/* Mobile: 4 primary sections + a "More" sheet exposing every section,
          so nothing essential is hidden on small screens. */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-label="كل الأقسام">
          <button className="absolute inset-0 h-full w-full bg-zinc-950/30" aria-label="إغلاق القائمة" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-16 border-t border-zinc-200 bg-white p-4 pb-6 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
            <div className="grid grid-cols-2 gap-2">
              {[{ to: '/dashboard', label: 'لوحتي' }, { to: '/challenge', label: 'تحدي اليوم' }, { to: '/pronunciation', label: 'النطق' }, { to: '/progress', label: 'تقدمي' }, { to: '/profile', label: 'حسابي' }, { to: '/privacy', label: 'سياسة الخصوصية' }].map(n => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-xl border px-4 py-3.5 text-sm font-medium ${isActive ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 text-zinc-800'}`}>{n.label}</NavLink>
              ))}
              {user
                ? <button onClick={() => { setMoreOpen(false); void signOut() }} className="rounded-xl border border-zinc-200 px-4 py-3.5 text-start text-sm font-medium text-zinc-800">تسجيل الخروج</button>
                : <><Link to="/login" className="rounded-xl border border-zinc-200 px-4 py-3.5 text-sm font-medium text-zinc-800">تسجيل الدخول</Link>
                   <Link to="/register" className="rounded-xl border border-teal-700 bg-teal-700 px-4 py-3.5 text-sm font-semibold text-white">إنشاء حساب</Link></>}
            </div>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur lg:hidden" aria-label="تنقل الجوال">
        <div className="grid grid-cols-5">
          {[{ to: '/', label: 'الرئيسية' }, { to: '/stories', label: 'القصص' }, { to: '/vocabulary', label: 'كلماتي' }, { to: '/review', label: 'مراجعة' }].map(n => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `py-3 text-center text-xs font-medium ${isActive ? 'text-zinc-900' : 'text-zinc-400'}`}>{n.label}</NavLink>
          ))}
          <button onClick={() => setMoreOpen(o => !o)} aria-expanded={moreOpen} className={`py-3 text-center text-xs font-medium ${moreOpen || moreActive ? 'text-zinc-900' : 'text-zinc-400'}`}>المزيد</button>
        </div>
      </nav>
    </div>
  )
}

export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect() } }, { threshold: 0.12 })
    obs.observe(el); return () => obs.disconnect()
  }, [])
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`transition-all duration-700 ${visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'} ${className}`}>{children}</div>
}

/** Pointer tilt + glow wrapper (disabled for touch / reduced motion by CSS). */
export function Tilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const onMove = (e: MouseEvent) => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`); el.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
  }
  const reset = () => { if (ref.current) ref.current.style.transform = '' }
  return <div ref={ref} onMouseMove={onMove} onMouseLeave={reset} className={`tilt-card transition-transform duration-200 ${className}`}>{children}</div>
}

export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const onMove = (e: MouseEvent) => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect()
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.15}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`
  }
  return <span ref={ref} onMouseMove={onMove} onMouseLeave={() => { if (ref.current) ref.current.style.transform = '' }} className="inline-block transition-transform duration-200">{children}</span>
}

/** Pure CSS-3D floating objects scene (lazy, decorative). See README for the Three.js decision. */
export function HeroScene() {
  return (
    <div className="scene3d" aria-hidden="true">
      <div className="orb orb-a" /><div className="orb orb-b" /><div className="orb orb-c" />
      <div className="ring3d" /><div className="cube3d"><span /><span /><span /></div>
      <svg className="ribbon" viewBox="0 0 600 200" preserveAspectRatio="none"><path d="M0 120 C 150 40, 300 190, 450 90 S 600 120, 600 120" fill="none" stroke="#e4e4e7" strokeWidth="26" strokeLinecap="round" opacity="0.7" /></svg>
    </div>
  )
}

export function NotConfigured() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900" role="note">
      الحسابات غير مفعّلة على هذا النشر بعد: لم يتم ضبط <span dir="ltr">VITE_SUPABASE_URL</span> و <span dir="ltr">VITE_SUPABASE_ANON_KEY</span>.
      يمكنك المتابعة كزائر — تقدمك محفوظ على هذا الجهاز. خطوات التفعيل الكاملة في ملف README داخل المشروع.
    </div>
  )
}
