import { supabase } from './supabase'

/**
 * Google sign-in that stays on OUR domain: the browser goes straight to
 * Google with a redirect back to https://<site>/login, and the returned
 * id_token is exchanged for a Supabase session via signInWithIdToken.
 * This keeps the Google consent screen associated with the site itself
 * (app name "Line by Line") instead of the Supabase project domain.
 * The Client ID is a public identifier (it appears in sign-in URLs).
 */
export const GOOGLE_CLIENT_ID = '1023403745819-r0gaanqtbv94qmaikq06emv0g5llf7ov.apps.googleusercontent.com'
const NONCE_KEY = 'lbl_google_nonce'
export const GOOGLE_ERROR_KEY = 'lbl_google_error'

function randomNonce(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Supabase's nonce contract: Google must receive the SHA-256 HASH of the
 * nonce (that hash is what lands in the id_token's nonce claim), while
 * signInWithIdToken receives the RAW nonce and hashes it internally for
 * comparison. Sending the raw nonce to Google instead makes Supabase
 * reject the exchange with "Nonces mismatch".
 */
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
}

/** Redirects the browser to Google. Returns an error message only if the
 *  flow cannot even start; on success the page navigates away. */
export async function startGoogleSignIn(): Promise<string | null> {
  if (!GOOGLE_CLIENT_ID) return 'Google sign-in is not configured.'
  const nonce = randomNonce()
  sessionStorage.setItem(NONCE_KEY, nonce)
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${window.location.origin}/login`,
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: await sha256Hex(nonce),
    prompt: 'select_account',
  })
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
  return null
}

function tokenNonce(token: string): string | null {
  try {
    const part = token.split('.')[1]
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')))
    return typeof json.nonce === 'string' ? json.nonce : null
  } catch { return null }
}

/**
 * If the URL hash carries Google's return (id_token or error), exchange the
 * token for a Supabase session. Returns an error message or null. The hash
 * is cleaned immediately so tokens never linger in the address bar.
 */
export async function handleGoogleRedirect(): Promise<string | null> {
  if (!supabase) return null
  const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : ''
  if (!raw) return null
  const params = new URLSearchParams(raw)
  const error = params.get('error')
  const idToken = params.get('id_token')
  if (!error && !idToken) return null
  history.replaceState(null, '', window.location.pathname + window.location.search)
  if (error) return `فشل الدخول بحساب Google: ${error}`
  const expected = sessionStorage.getItem(NONCE_KEY)
  sessionStorage.removeItem(NONCE_KEY)
  // The token's nonce claim holds the HASH of the stored raw nonce.
  if (!expected || !idToken || tokenNonce(idToken) !== await sha256Hex(expected)) {
    return 'تعذّر التحقق من ردّ Google. حاول تسجيل الدخول مرة أخرى.'
  }
  const { error: exErr } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken, nonce: expected })
  if (exErr) return exErr.message
  if (window.location.pathname === '/login') window.location.replace('/')
  return null
}
