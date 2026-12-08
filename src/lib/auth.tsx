import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from './supabase'
import { migrateGuestProgress } from './sync'
import { startGoogleSignIn, handleGoogleRedirect, GOOGLE_ERROR_KEY } from './google'

interface AuthCtx {
  user: User | null; session: Session | null; loading: boolean; configured: boolean;
  signIn: (e: string, p: string) => Promise<string | null>
  signUp: (e: string, p: string) => Promise<string | null>
  signInGoogle: () => Promise<string | null>
  signOut: () => Promise<void>
  resetPassword: (e: string) => Promise<string | null>
  syncMessage: string
}
const Ctx = createContext<AuthCtx | null>(null)

/**
 * Users already synced in this app load. migrateGuestProgress is pull-merge-
 * push (safe to repeat), but re-running it on every session/token event is
 * wasteful and can race itself, so each user syncs once per page load;
 * Profile's button remains available for a manual re-sync.
 */
const syncedUsers = new Set<string>()

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncMessage, setSyncMessage] = useState('')

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    const sb = supabase
    // If we just returned from Google, exchange the id_token for a session
    // first; an error is stashed for the login page to display.
    handleGoogleRedirect()
      .then(msg => { if (msg) sessionStorage.setItem(GOOGLE_ERROR_KEY, msg) })
      .catch(() => {})
      .finally(() => {
        sb.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
      })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      // A recovery link signs the user in with a PASSWORD_RECOVERY event:
      // send them to the page where they actually set the new password
      // instead of leaving them on /login with an unexplained session.
      if (event === 'PASSWORD_RECOVERY' && window.location.pathname !== '/update-password') {
        window.location.assign('/update-password')
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const userId = session?.user?.id
    if (!userId || syncedUsers.has(userId)) return
    syncedUsers.add(userId)
    migrateGuestProgress(userId).then(r => {
      if (r.ok) setSyncMessage(r.message)
      else console.warn('Line by Line sync:', r.message)
    })
  }, [session?.user?.id])

  const err = (e: { message: string } | null) => e?.message ?? null
  const value: AuthCtx = {
    user: session?.user ?? null, session, loading, configured: supabaseConfigured, syncMessage,
    signIn: async (e, p) => supabase ? err((await supabase.auth.signInWithPassword({ email: e, password: p })).error) : 'Supabase is not configured.',
    signUp: async (e, p) => supabase ? err((await supabase.auth.signUp({ email: e, password: p })).error) : 'Supabase is not configured.',
    signInGoogle: async () => supabase ? startGoogleSignIn() : 'Supabase is not configured.',
    signOut: async () => { await supabase?.auth.signOut() },
    resetPassword: async e => supabase ? err((await supabase.auth.resetPasswordForEmail(e, { redirectTo: `${window.location.origin}/update-password` })).error) : 'Supabase is not configured.',
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
