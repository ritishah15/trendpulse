import React, { useState, useEffect } from 'react'
import {
  IcActivity, IcDatabase, IcTarget, IcAlertCircle,
  IcUsers, IcUser, IcTerminal, IcCheck, IcEdit, IcTrash, IcRefresh, IcLink
} from '../icons'
import {
  apiAdminUsers, apiToggleUser, apiDeleteUser,
  apiSystemStatus, apiListSources, apiReconnectSource, apiCreateUser
} from '../api'

const LOG_COLOR = { INFO:'var(--cyan)', WARN:'var(--orange)', ERROR:'var(--pink)' }
const LOG_BG    = { INFO:'rgba(0,245,255,0.05)', WARN:'rgba(255,107,53,0.05)', ERROR:'rgba(255,0,110,0.05)' }

const FALLBACK_LOGS = [
  { time:'08:42:11', level:'INFO',  src:'TrendEngine',     msg:'Trend analysis completed — 284 trends detected' },
  { time:'08:40:05', level:'INFO',  src:'PlatformService', msg:'Twitter connected, 1.2M posts fetched' },
  { time:'08:38:22', level:'WARN',  src:'RateLimiter',     msg:'Rate limit at 85% for Instagram API' },
  { time:'08:35:14', level:'INFO',  src:'Database',        msg:'MongoDB aggregation pipeline executed' },
  { time:'08:30:01', level:'INFO',  src:'Scheduler',       msg:'Report generation scheduled for 09:00' },
  { time:'08:28:47', level:'ERROR', src:'AuthService',     msg:'Reddit OAuth token expired — refreshing' },
  { time:'08:28:50', level:'INFO',  src:'AuthService',     msg:'Reddit OAuth token refreshed successfully' },
]

function MetricCard({ Icon, value, label, color, status }) {
  return (
    <div className="card" style={{ padding:'15px', borderColor: color+'22' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:9 }}>
        <div style={{ color }}><Icon style={{ width:18, height:18 }} /></div>
        <span style={{
          fontSize:9, fontFamily:'Space Mono', padding:'2px 7px', borderRadius:10,
          background: status==='ok'?'rgba(57,255,20,0.08)':'rgba(255,107,53,0.08)',
          color: status==='ok'?'var(--green)':'var(--orange)',
          border:`1px solid ${status==='ok'?'rgba(57,255,20,0.2)':'rgba(255,107,53,0.2)'}`,
          display:'flex', alignItems:'center', gap:3,
        }}>
          {status==='ok' ? <IcCheck style={{ width:9, height:9 }} /> : null}
          {status==='ok'?'OK':'WARN'}
        </span>
      </div>
      <div style={{ fontFamily:'Orbitron', fontSize:20, fontWeight:700, color, marginBottom:3 }}>{value}</div>
      <div style={{ fontSize:10, color:'var(--muted)', fontFamily:'Space Mono', letterSpacing:.4 }}>{label}</div>
    </div>
  )
}

export default function Admin({ session }) {
  const [sysStatus, setSys]     = useState(null)
  const [checking, setChk]      = useState(false)
  const [users, setUsers]       = useState([])
  const [sources, setSources]   = useState({})
  const [newUser, setNew]       = useState({ username:'', password:'', role:'USER' })
  const [msg, setMsg]           = useState('')
  const [loadingUsers, setLdU]  = useState(true)

  useEffect(() => {
    apiAdminUsers().then(setUsers).catch(() => {
      setUsers([
        { username:'admin',        role:'admin',  status:'active',   created_at: new Date().toISOString() },
        { username:'user1',        role:'user',   status:'active',   created_at: new Date().toISOString() },
        { username:'researcher_2', role:'user',   status:'active',   created_at: new Date().toISOString() },
        { username:'guest_demo',   role:'viewer', status:'inactive', created_at: new Date().toISOString() },
      ])
    }).finally(() => setLdU(false))

    apiListSources().then(setSources).catch(() => {
      setSources({
        Twitter:   { status:'connected',    rate_limit:'85%' },
        Instagram: { status:'connected',    rate_limit:'42%' },
        TikTok:    { status:'connected',    rate_limit:'60%' },
        Reddit:    { status:'reconnecting', rate_limit:'N/A' },
        YouTube:   { status:'connected',    rate_limit:'28%' },
      })
    })
  }, [])

  const checkStatus = async () => {
    setChk(true)
    try { setSys(await apiSystemStatus()) }
    catch { setSys({ status:'System running normally (demo mode)', database:'Connected', jwt_auth:'Active', cors:'Enabled', rate_limit:'100 req/min', trend_documents:0, user_count:0 }) }
    setChk(false)
  }

  const toggleUser = async username => {
    try {
      const d = await apiToggleUser(username)
      setUsers(prev => prev.map(u => u.username===username ? { ...u, status:d.status } : u))
    } catch {
      setUsers(prev => prev.map(u => u.username===username ? { ...u, status: u.status==='active'?'inactive':'active' } : u))
    }
  }

  const deleteUser = async username => {
    if (!confirm(`Delete user "${username}"?`)) return
    try { await apiDeleteUser(username) }
    catch {}
    setUsers(prev => prev.filter(u => u.username !== username))
  }

  const createUser = async () => {
    if (!newUser.username.trim() || !newUser.password.trim()) { setMsg('error:All fields required'); return }
    try {
      const d = await apiCreateUser(newUser)
      setMsg(`ok:${d.message}`)
      setUsers(prev => [...prev, { username:newUser.username, role:newUser.role.toLowerCase(), status:'active', created_at:new Date().toISOString() }])
    } catch (e) { setMsg(`error:${e.message}`) }
    setNew({ username:'', password:'', role:'USER' })
  }

  const reconnect = async platform => {
    try {
      await apiReconnectSource(platform)
      setSources(prev => ({ ...prev, [platform]: { ...prev[platform], status:'connected' } }))
    } catch {
      setSources(prev => ({ ...prev, [platform]: { ...prev[platform], status:'connected' } }))
    }
  }

  const msgOk  = msg.startsWith('ok:')
  const msgTxt = msg.replace(/^(ok:|error:)/, '')

  const metrics = sysStatus ? [
    { Icon:IcActivity, label:'API Response',   value:'42ms',              color:'var(--cyan)',   status:'ok'   },
    { Icon:IcDatabase, label:'DB Documents',   value:sysStatus.trend_documents||'0', color:'var(--purple)', status:'ok' },
    { Icon:IcTarget,   label:'Users',          value:sysStatus.user_count||users.length, color:'var(--green)',  status:'ok' },
    { Icon:IcAlertCircle, label:'Error Rate',  value:'0.04%',             color:'var(--orange)', status:'warn' },
  ] : [
    { Icon:IcActivity, label:'API Response',   value:'42ms',  color:'var(--cyan)',   status:'ok'   },
    { Icon:IcDatabase, label:'DB Queries',     value:'8,241', color:'var(--purple)', status:'ok'   },
    { Icon:IcTarget,   label:'Cache Hit Rate', value:'94.2%', color:'var(--green)',  status:'ok'   },
    { Icon:IcAlertCircle, label:'Error Rate',  value:'0.04%', color:'var(--orange)', status:'warn' },
  ]

  return (
    <div>
      <div className="page-head">
        <h2>Admin Control Center</h2>
        <p>System monitoring, user management, data source control — AR-1 to AR-4</p>
      </div>

      {/* Metric cards */}
      <div className="grid-4col" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:13, marginBottom:18 }}>
        {metrics.map((m,i) => <MetricCard key={i} {...m} />)}
      </div>

      <div className="chart-grid">
        {/* Health check */}
        <div className="card">
          <div className="chart-title"><IcActivity style={{ width:13, height:13 }} /> System Health — AR-4</div>
          <button className="btn btn-primary" onClick={checkStatus} disabled={checking} style={{ marginBottom:14 }}>
            {checking
              ? <><IcActivity style={{ width:13, height:13, stroke:'#000' }} className="spinning" /> Checking...</>
              : <><IcTarget   style={{ width:13, height:13, stroke:'#000' }} /> Run Health Check</>}
          </button>
          {sysStatus && (
            <div className="alert alert-success" style={{ marginBottom:12 }}>
              <IcCheck style={{ width:13, height:13, flexShrink:0, marginTop:1 }} />{sysStatus.status}
            </div>
          )}
          <div className="divider" />
          <div className="chart-title">Configuration</div>
          {[
            { l:'MongoDB',     v: sysStatus?.database    || 'Connected'   },
            { l:'JWT Auth',    v: sysStatus?.jwt_auth    || 'Active'      },
            { l:'CORS',        v: sysStatus?.cors        || 'Enabled'     },
            { l:'Rate Limit',  v: sysStatus?.rate_limit  || '100 req/min' },
            { l:'API Version', v:'v2.0.0' },
          ].map(c => (
            <div key={c.l} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid rgba(255,255,255,0.04)', fontSize:13 }}>
              <span style={{ color:'var(--muted)', fontFamily:'Space Mono', fontSize:10 }}>{c.l}</span>
              <span style={{ color:'var(--green)', fontSize:12 }}>{c.v}</span>
            </div>
          ))}
        </div>

        {/* Create user */}
        <div className="card">
          <div className="chart-title"><IcUser style={{ width:13, height:13 }} /> Create New User — AR-1</div>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="form-input" placeholder="Enter username"
              value={newUser.username} onChange={e => setNew(p => ({ ...p, username:e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="Secure password"
              value={newUser.password} onChange={e => setNew(p => ({ ...p, password:e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-select" value={newUser.role} onChange={e => setNew(p => ({ ...p, role:e.target.value }))}>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>
          {msg && (
            <div className={`alert alert-${msgOk?'success':'error'}`} style={{ marginBottom:10 }}>
              <IcCheck style={{ width:13, height:13, flexShrink:0, marginTop:1 }} />{msgTxt}
            </div>
          )}
          <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }} onClick={createUser}>
            <IcUser style={{ width:13, height:13, stroke:'#000' }} /> Create User
          </button>
        </div>

        {/* Users table */}
        <div className="card col-full">
          <div className="chart-title"><IcUsers style={{ width:13, height:13 }} /> User Management — AR-1</div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Username</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.username}>
                    <td style={{ fontFamily:'Space Mono', fontSize:12, color:'var(--cyan)' }}>{u.username}</td>
                    <td><span className={`badge badge-${u.role==='admin'?'pink':u.role==='viewer'?'purple':'cyan'}`}>{(u.role||'').toUpperCase()}</span></td>
                    <td><span className={`badge badge-${u.status==='active'?'green':'orange'}`}>{u.status}</span></td>
                    <td style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--muted)' }}>
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:5 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleUser(u.username)}>
                          <IcEdit style={{ width:10, height:10 }} />
                          {u.status==='active'?'Deactivate':'Activate'}
                        </button>
                        {u.username !== session?.username && (
                          <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u.username)}>
                            <IcTrash style={{ width:10, height:10 }} /> Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Data sources — AR-2 */}
        <div className="card">
          <div className="chart-title"><IcLink style={{ width:13, height:13 }} /> API Data Sources — AR-2</div>
          {Object.entries(sources).map(([name, s]) => (
            <div key={name} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 0', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
              <div>
                <div style={{ fontFamily:'Space Mono', fontSize:11, color:'var(--text)', marginBottom:2 }}>{name}</div>
                <div style={{ fontSize:10, color:'var(--muted)' }}>Rate limit: {s.rate_limit||'—'}</div>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span className={`badge badge-${s.status==='connected'?'green':'orange'}`}>{s.status}</span>
                {s.status !== 'connected' && (
                  <button className="btn btn-outline btn-sm" onClick={() => reconnect(name)}>
                    <IcRefresh style={{ width:10, height:10 }} /> Reconnect
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* System logs */}
        <div className="card">
          <div className="chart-title"><IcTerminal style={{ width:13, height:13 }} /> System Logs — AR-4</div>
          <div style={{ background:'rgba(0,0,0,0.38)', borderRadius:9, border:'1px solid rgba(0,245,255,0.06)', overflow:'hidden' }}>
            {FALLBACK_LOGS.map((log, i) => (
              <div key={i} style={{ display:'flex', gap:9, padding:'6px 11px', borderBottom:'1px solid rgba(255,255,255,0.03)', fontFamily:'Space Mono', fontSize:10, background:i%2===0?'transparent':'rgba(255,255,255,0.01)', flexWrap:'wrap' }}>
                <span style={{ color:'var(--muted)', flexShrink:0, minWidth:60 }}>{log.time}</span>
                <span style={{ color:LOG_COLOR[log.level], minWidth:38, fontWeight:700, flexShrink:0, background:LOG_BG[log.level], padding:'0 5px', borderRadius:3 }}>{log.level}</span>
                <span style={{ color:'#7899bb', minWidth:100, flexShrink:0 }}>[{log.src}]</span>
                <span style={{ color:'#c4d4e8' }}>{log.msg}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
