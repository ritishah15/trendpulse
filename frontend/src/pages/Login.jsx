import React, { useState } from 'react'
import { IcSignal, IcUser, IcShield, IcArrowRight, IcAlertCircle, IcCheck, IcSpin } from '../icons'
import { apiLogin, apiRegister } from '../api'

export default function Login({ onLogin }) {
  const [mode, setMode]     = useState('login')
  const [role, setRole]     = useState('user')
  const [username, setUser] = useState('')
  const [password, setPass] = useState('')
  const [error, setError]   = useState('')
  const [success, setSuc]   = useState('')
  const [loading, setLoad]  = useState(false)

  const submit = async () => {
    if (!username.trim() || !password.trim()) { setError('Username and password are required'); return }
    setLoad(true); setError(''); setSuc('')
    try {
      if (mode === 'login') {
        const d = await apiLogin(username.trim(), password)
        onLogin(d.access_token, d.role, d.username || username.trim())
      } else {
        await apiRegister(username.trim(), password, role)
        setSuc('Account created. You can now sign in.')
        setMode('login')
      }
    } catch (err) {
      // Demo fallback: if backend is offline, allow any login
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        onLogin('demo-' + Date.now(), role, username.trim() || 'demo')
      } else {
        setError(err.message || 'An error occurred')
      }
    }
    setLoad(false)
  }

  return (
    <div className="auth-page">
      <style>{`.spinning{animation:spin 1s linear infinite;display:inline-block}@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      <div className="auth-card">
        <div className="auth-inner">

          {/* Logo */}
          <div className="auth-logo">
            <div className="auth-logo-icon"><IcSignal style={{ width:24, height:24, stroke:'#000', strokeWidth:2.2 }} /></div>
            <h1>TRENDPULSE</h1>
            <p>Social Media Intelligence Platform</p>
          </div>

          {/* Role selector */}
          <div className="role-sel">
            {[
              { val:'user',  label:'User',  Icon:IcUser  },
              { val:'admin', label:'Admin', Icon:IcShield },
            ].map(({ val, label, Icon }) => (
              <button
                key={val} type="button"
                className={`role-btn ${role === val ? (val === 'admin' ? 'admin-active' : 'user-active') : ''}`}
                onClick={() => setRole(val)}
              >
                <Icon style={{ width:18, height:18 }} />
                {label}
              </button>
            ))}
          </div>

          {/* Mode toggle */}
          <div className="mode-toggle">
            {[['login','Sign In'],['register','Register']].map(([m, lbl]) => (
              <button
                key={m} type="button"
                onClick={() => { setMode(m); setError(''); setSuc('') }}
                style={{
                  background: mode === m ? 'linear-gradient(135deg,var(--cyan),var(--purple))' : 'transparent',
                  color: mode === m ? '#000' : 'var(--muted)',
                }}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Alerts */}
          {error && (
            <div className="alert alert-error">
              <IcAlertCircle style={{ width:13, height:13, flexShrink:0, marginTop:1 }} />
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success">
              <IcCheck style={{ width:13, height:13, flexShrink:0, marginTop:1 }} />
              {success}
            </div>
          )}

          {/* Fields */}
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="form-input" type="text" placeholder="Enter username"
              value={username} onChange={e => setUser(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="Enter password"
              value={password} onChange={e => setPass(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          <button
            className="btn btn-primary"
            style={{ width:'100%', justifyContent:'center', padding:'13px', fontSize:13, letterSpacing:2, marginTop:6 }}
            onClick={submit} disabled={loading} type="button"
          >
            {loading
              ? <><IcSpin style={{ width:14, height:14, stroke:'#000' }} className="spinning" /> Processing</>
              : <>{mode === 'login' ? 'Launch Dashboard' : 'Create Account'} <IcArrowRight style={{ width:14, height:14, stroke:'#000' }} /></>
            }
          </button>

          <p style={{ textAlign:'center', marginTop:18, color:'var(--muted)', fontSize:10, fontFamily:'Space Mono', lineHeight:1.6 }}>
            Default accounts: admin / admin123 &nbsp;·&nbsp; user1 / user123<br />
            Backend offline? Any credentials work in demo mode.
          </p>
        </div>
      </div>
    </div>
  )
}
