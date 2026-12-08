import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './lib/auth'
import { Layout } from './components/shared'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Stories from './pages/Stories'
import Typing from './pages/Typing'
import Vocabulary from './pages/Vocabulary'
import Review from './pages/Review'
import Pronunciation from './pages/Pronunciation'
import Quiz from './pages/Quiz'
import ProgressPage from './pages/ProgressPage'
import Profile from './pages/Profile'
import UpdatePassword from './pages/UpdatePassword'
import Privacy from './pages/Privacy'
import { Login, Register, Reset } from './pages/Auth'

function Protected({ children }: { children: ReactNode }) {
  const { user, loading, configured } = useAuth()
  const loc = useLocation()
  if (loading) return <p className="py-24 text-center text-zinc-400">جارٍ التحميل…</p>
  // When Supabase is not configured there is no account system to gate on:
  // the app stays fully usable in guest mode instead of dead-ending at login.
  if (configured && !user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Landing />} />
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
      </BrowserRouter>
    </AuthProvider>
  )
}
