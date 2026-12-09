import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, type ReactNode } from 'react'
import { AuthProvider, useAuth } from './lib/auth'
import { WELCOMED_KEY } from './lib/store'
import { Layout } from './components/shared'
import Landing from './pages/Landing'

// Route-level code splitting: the landing page ships in the main bundle for
// first paint; every other page loads on demand, which keeps the initial
// JavaScript small (the single-bundle build previously exceeded 500 kB).
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Stories = lazy(() => import('./pages/Stories'))
const Typing = lazy(() => import('./pages/Typing'))
const Vocabulary = lazy(() => import('./pages/Vocabulary'))
const Review = lazy(() => import('./pages/Review'))
const Pronunciation = lazy(() => import('./pages/Pronunciation'))
const Quiz = lazy(() => import('./pages/Quiz'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
const Profile = lazy(() => import('./pages/Profile'))
const UpdatePassword = lazy(() => import('./pages/UpdatePassword'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Welcome = lazy(() => import('./pages/Welcome'))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const Challenge = lazy(() => import('./pages/Challenge'))
const Login = lazy(() => import('./pages/Auth').then(m => ({ default: m.Login })))
const Register = lazy(() => import('./pages/Auth').then(m => ({ default: m.Register })))
const Reset = lazy(() => import('./pages/Auth').then(m => ({ default: m.Reset })))

function Protected({ children }: { children: ReactNode }) {
  const { user, loading, configured } = useAuth()
  const loc = useLocation()
  if (loading) return <p className="py-24 text-center text-zinc-400">جارٍ التحميل…</p>
  // When Supabase is not configured there is no account system to gate on:
  // the app stays fully usable in guest mode instead of dead-ending at login.
  if (configured && !user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}

/**
 * First-visit gate for the home route only: a signed-out visitor who has
 * not seen the welcome screen yet is sent there once (flag in localStorage).
 * Deep links to any other route are never intercepted, signed-in users are
 * never gated, and the welcome screen itself stays reachable at /welcome.
 */
function HomeGate() {
  const { user, loading } = useAuth()
  if (loading) return <p className="py-24 text-center text-zinc-400">جارٍ التحميل…</p>
  let welcomed = true
  try { welcomed = Boolean(localStorage.getItem(WELCOMED_KEY)) } catch { /* storage blocked: do not trap */ }
  if (!user && !welcomed) return <Navigate to="/welcome" replace />
  return <Landing />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<p className="py-24 text-center text-zinc-400">جارٍ التحميل…</p>}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomeGate />} />
              <Route path="welcome" element={<Welcome />} />
              <Route path="onboarding" element={<Onboarding />} />
              <Route path="challenge" element={<Challenge />} />
              <Route path="dashboard" element={<Protected><Dashboard /></Protected>} />
              <Route path="stories" element={<Stories />} />
              <Route path="practice/:id" element={<Typing />} />
              <Route path="vocabulary" element={<Vocabulary />} />
              <Route path="review" element={<Review />} />
              <Route path="pronunciation" element={<Pronunciation />} />
              <Route path="quiz/:id" element={<Quiz />} />
              <Route path="progress" element={<Protected><ProgressPage /></Protected>} />
              <Route path="profile" element={<Protected><Profile /></Protected>} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="reset" element={<Reset />} />
              <Route path="update-password" element={<UpdatePassword />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
