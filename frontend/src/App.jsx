import React, { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout    from './components/Layout'
import AiBot     from './components/AiBot'
import Login     from './pages/Login'
import Dashboard from './pages/Dashboard'
import Trends    from './pages/Trends'
import Compare   from './pages/Compare'
import Reports   from './pages/Reports'
import Admin     from './pages/Admin'

export default function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tp_session') || 'null') }
    catch { return null }
  })

  const handleLogin = (token, role, username) => {
    const s = { token, role, username }
    setSession(s)
    localStorage.setItem('tp_session', JSON.stringify(s))
  }

  const handleLogout = () => {
    setSession(null)
    localStorage.removeItem('tp_session')
  }

  const Bg = () => (
    <>
      <div className="bg-grid" />
      <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
      <div className="scan-line" />
    </>
  )

  if (!session) return <><Bg /><Login onLogin={handleLogin} /></>

  const isAdmin = session.role === 'admin'

  return (
    <BrowserRouter>
      <Bg />
      <Layout onLogout={handleLogout} session={session}>
        <Routes>
          <Route path="/"          element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard session={session} />} />
          <Route path="/trends"    element={<Trends    session={session} />} />
          <Route path="/compare"   element={<Compare   session={session} />} />
          <Route path="/reports"   element={<Reports   session={session} />} />
          <Route path="/admin"     element={isAdmin
            ? <Admin session={session} />
            : <Navigate to="/dashboard" replace />}
          />
          <Route path="*"          element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
      <AiBot />
    </BrowserRouter>
  )
}
