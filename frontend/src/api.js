/**
 * TrendPulse API client
 * All calls proxy through Vite dev server to Flask on :5000
 */

const getToken = () => {
  try { return JSON.parse(localStorage.getItem('tp_session') || 'null')?.token || '' }
  catch { return '' }
}

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization:  `Bearer ${getToken()}`,
})

const handle = async (res) => {
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

// ── Auth ─────────────────────────────────────────────────────────────────
export const apiLogin = (username, password) =>
  fetch('/login', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({username,password}) }).then(handle)

export const apiRegister = (username, password, role) =>
  fetch('/register', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({username,password,role}) }).then(handle)

export const apiLogout = () =>
  fetch('/logout', { method:'POST', headers:authHeaders() }).then(handle)

// ── Trends ────────────────────────────────────────────────────────────────
export const apiGetTrends = (params = {}) => {
  const q = new URLSearchParams(params).toString()
  return fetch(`/api/trends${q ? '?' + q : ''}`, { headers: authHeaders() }).then(handle)
}

export const apiGetDashboard = () =>
  fetch('/api/dashboard', { headers: authHeaders() }).then(handle)

export const apiGetEngagement = (platform) => {
  const q = platform ? `?platform=${platform}` : ''
  return fetch(`/api/engagement${q}`, { headers: authHeaders() }).then(handle)
}

// ── Compare ───────────────────────────────────────────────────────────────
export const apiCompare = () =>
  fetch('/api/compare', { headers: authHeaders() }).then(handle)

// ── Reports ───────────────────────────────────────────────────────────────
export const apiGenerateReport = (period = '7d') =>
  fetch(`/api/report?period=${period}`, { headers: authHeaders() }).then(handle)

export const apiReportHistory = () =>
  fetch('/api/reports/history', { headers: authHeaders() }).then(handle)

// ── Admin ─────────────────────────────────────────────────────────────────
export const apiAdminUsers = () =>
  fetch('/admin/users', { headers: authHeaders() }).then(handle)

export const apiToggleUser = (username) =>
  fetch(`/admin/users/${username}/toggle`, { method:'PATCH', headers: authHeaders() }).then(handle)

export const apiDeleteUser = (username) =>
  fetch(`/admin/users/${username}`, { method:'DELETE', headers: authHeaders() }).then(handle)

export const apiSystemStatus = () =>
  fetch('/admin/status', { headers: authHeaders() }).then(handle)

export const apiListSources = () =>
  fetch('/admin/sources', { headers: authHeaders() }).then(handle)

export const apiReconnectSource = (platform) =>
  fetch(`/admin/sources/${platform}/reconnect`, { method:'POST', headers: authHeaders() }).then(handle)

export const apiCreateUser = (data) =>
  fetch('/register', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) }).then(handle)
