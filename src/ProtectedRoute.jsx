import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'

// Wraps every page that needs a login.
export default function ProtectedRoute() {
  const { session, loading } = useAuth()

  if (loading) return <p className="center">Loading…</p>
  if (!session) return <Navigate to="/login" replace />

  return <Outlet />
}
