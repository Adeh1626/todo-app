import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { supabase } from './lib/supabase'
import { useAuth } from './AuthContext'
import { displayName } from './displayName'
import ProtectedRoute from './ProtectedRoute'
import ThemeToggle from './components/ThemeToggle'
import Login from './pages/Login'
import Lists from './pages/Lists'
import ListDetail from './pages/ListDetail'

function Layout() {
  const { session } = useAuth()

  return (
    <div className="shell">
      <div className="hero" aria-hidden="true" />
      <header className="app-header">
        <div>
          <p className="brand">To-Do Lists</p>
          <p className="tagline">Small steps, done.</p>
        </div>
        <div className="header-actions">
          <span className="who">{displayName(session?.user?.email)}</span>
          <ThemeToggle />
          <button
            type="button"
            className="pill glass"
            onClick={() => supabase.auth.signOut()}
          >
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>
      <Outlet />
      <p className="footer-note">One task at a time.</p>
    </div>
  )
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Lists />} />
          <Route path="/lists/:id" element={<ListDetail />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
