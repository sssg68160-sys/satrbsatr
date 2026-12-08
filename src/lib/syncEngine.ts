import { pushCloudState } from './sync'
import { LS_KEY } from './store'

/**
 * Automatic background synchronization for signed-in users.
 *
 * The login flow (auth.tsx) already performs the full pull-merge-push. This
 * engine covers the rest of the session: it watches the local progress store
 * and, when it changes, pushes the new state up (push-only — pulling mid-
 * session could fight a page that holds its own in-memory copy). It tracks
 * connectivity, retries failures with backoff, and exposes an observable
 * status so the UI can show syncing / synced / offline / failed honestly
 * instead of failing silently.
 */
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'failed'

let status: SyncStatus = 'idle'
let lastSyncedHash: string | null = null
let inFlight = false
let retryCount = 0
let retryTimer: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<(s: SyncStatus) => void>()

function setStatus(s: SyncStatus) {
  if (status === s) return
  status = s
  listeners.forEach(fn => { try { fn(s) } catch { /* listener errors must not break sync */ } })
}

export function getSyncStatus(): SyncStatus { return status }
export function subscribeSyncStatus(fn: (s: SyncStatus) => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

function storeHash(): string {
  try { return localStorage.getItem(LS_KEY) ?? '' } catch { return '' }
}

const RETRY_DELAYS = [30_000, 90_000, 240_000]

async function attemptPush(userId: string): Promise<void> {
  if (inFlight) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) { setStatus('offline'); return }
  inFlight = true
  setStatus('syncing')
  try {
    const hashBefore = storeHash()
    const r = await pushCloudState(userId)
    if (r.ok) {
      // Only the state we actually read counts as synced; anything written
      // during the push is picked up by the next tick.
      lastSyncedHash = hashBefore
      retryCount = 0
      setStatus('synced')
    } else {
      setStatus('failed')
      scheduleRetry(userId)
    }
  } catch {
    setStatus('failed')
    scheduleRetry(userId)
  } finally {
    inFlight = false
  }
}

function scheduleRetry(userId: string) {
  if (retryTimer || retryCount >= RETRY_DELAYS.length) return
  const delay = RETRY_DELAYS[retryCount]
  retryCount++
  retryTimer = setTimeout(() => { retryTimer = null; void attemptPush(userId) }, delay)
}

/**
 * Starts the engine for a signed-in user; returns a stop function. The
 * current local state is the baseline (login sync already handled it), so
 * only later changes trigger pushes.
 */
export function startAutoSync(userId: string): () => void {
  lastSyncedHash = storeHash()
  retryCount = 0
  if (typeof navigator !== 'undefined' && !navigator.onLine) setStatus('offline')
  const tick = () => {
    if (storeHash() !== lastSyncedHash) void attemptPush(userId)
  }
  const interval = setInterval(tick, 15_000)
  const onOnline = () => { retryCount = 0; tick() }
  const onOffline = () => setStatus('offline')
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  return () => {
    clearInterval(interval)
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null }
  }
}
