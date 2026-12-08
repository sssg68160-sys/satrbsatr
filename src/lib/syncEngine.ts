import { migrateGuestProgress, pushCloudState } from './sync'
import { LS_KEY } from './store'

/**
 * Automatic background synchronization for signed-in users.
 *
 * The login flow (auth.tsx) performs the full pull-merge-push. This engine
 * covers the rest of the session in two directions:
 *
 * - PUSH: it watches the local progress store and, when it changes, pushes
 *   the new state up every 15 s (with offline awareness and backoff retry).
 * - REFRESH (pull-merge): when the app regains focus, becomes visible, or
 *   reconnects — throttled to at most once a minute — it runs the same
 *   pull-merge-push as login, so changes made on another device arrive
 *   WITHOUT logging out. The refresh only runs when the local store has no
 *   unsynced changes (its hash equals the last synced hash): with nothing
 *   local at stake, the merge — which is monotonic per data type (max /
 *   union / later-day) — cannot lose local work, and mounted pages are
 *   told to reload their progress via the 'typeline:cloud-merged' event.
 *   When local changes ARE pending, pushing them takes priority and the
 *   refresh waits for a later trigger.
 *
 * This is periodic/opportunistic sync, NOT real-time sync: two devices
 * editing at the same moment reconcile at the next refresh or login.
 * Status is observable so the UI can show syncing / synced / offline /
 * failed honestly instead of failing silently.
 */
export type SyncStatus = 'idle' | 'pending' | 'syncing' | 'synced' | 'offline' | 'failed'

let status: SyncStatus = 'idle'
let lastSyncedHash: string | null = null
let inFlight = false
let lastRefreshAt = 0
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

const REFRESH_MIN_INTERVAL = 60_000

/**
 * Pull-merge refresh (see the header comment for the safety rule). Runs the
 * full two-way sync used at login; on success, mounted pages reload their
 * progress from the merged store. Never throws.
 */
async function attemptRefresh(userId: string): Promise<void> {
  if (inFlight) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) { setStatus('offline'); return }
  if (Date.now() - lastRefreshAt < REFRESH_MIN_INTERVAL) return
  if (storeHash() !== lastSyncedHash) return // unsynced local changes: push first, refresh later
  inFlight = true
  lastRefreshAt = Date.now()
  setStatus('syncing')
  try {
    const r = await migrateGuestProgress(userId)
    if (r.ok) {
      lastSyncedHash = storeHash()
      retryCount = 0
      setStatus('synced')
      try { window.dispatchEvent(new Event('typeline:cloud-merged')) } catch { /* non-browser env */ }
    } else {
      setStatus('failed')
    }
  } catch {
    setStatus('failed')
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
    if (storeHash() === lastSyncedHash) return
    if (typeof navigator !== 'undefined' && !navigator.onLine) { setStatus('offline'); return }
    if (inFlight) { setStatus('pending'); return }
    void attemptPush(userId)
  }
  const interval = setInterval(tick, 15_000)
  const onOnline = () => { retryCount = 0; tick(); void attemptRefresh(userId) }
  const onOffline = () => setStatus('offline')
  const onFocus = () => { void attemptRefresh(userId) }
  const onVisibility = () => { if (document.visibilityState === 'visible') void attemptRefresh(userId) }
  // The store announces every local write; surface "pending" immediately so
  // the indicator never claims "synced" while changes are still waiting.
  const onLocalChanged = () => {
    if (storeHash() !== lastSyncedHash && (status === 'idle' || status === 'synced')) setStatus('pending')
  }
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  window.addEventListener('focus', onFocus)
  window.addEventListener('typeline:local-changed', onLocalChanged)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    clearInterval(interval)
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
    window.removeEventListener('focus', onFocus)
    window.removeEventListener('typeline:local-changed', onLocalChanged)
    document.removeEventListener('visibilitychange', onVisibility)
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null }
  }
}
