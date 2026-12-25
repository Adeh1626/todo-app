import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { useAuth } from './AuthContext'
import ProtectedRoute from './ProtectedRoute'
import Login from './pages/Login'
import Lists from './pages/Lists'
import ListDetail from './pages/ListDetail'

function Layout() {
  const { session } = useAuth()

  return (
    <>
      <header className="topbar">
        <strong>To-Do Lists</strong>
        <span className="who">{session?.user?.email}</span>
        <button onClick={() => supabase.auth.signOut()}>Log out</button>
      </header>
      <Outlet />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  )
}