import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { IcDashboard, IcTrends, IcCompare, IcReport, IcAdmin, IcLogout, IcSignal } from '../icons'

const NAV = [
  { to: '/dashboard', Icon: IcDashboard, label: 'Dashboard'        },
  { to: '/trends',    Icon: IcTrends,    label: 'Trend Analyzer'    },
  { to: '/compare',   Icon: IcCompare,   label: 'Platform Compare'  },
  { to: '/reports',   Icon: IcReport,    label: 'Reports'           },
  { to: '/admin',     Icon: IcAdmin,     label: 'Admin'             },
]

const PAGE_TITLES = {
  '/dashboard': 'Overview Dashboard',
  '/trends':    'Trend Analyzer',
  '/compare':   'Platform Comparison',
  '/reports':   'Intelligence Reports',
  '/admin':     'Admin Control Center',
}

const PLATFORM_BARS = [
  { label: 'Twitter',   val: '2.4M', pct: '75%', color: 'var(--cyan)'   },
  { label: 'TikTok',    val: '3.1M', pct: '90%', color: 'var(--purple)' },
  { label: 'Instagram', val: '1.8M', pct: '60%', color: 'var(--pink)'   },
]

export default function Layout({ children, onLogout, session }) {
  const [open, setOpen] = useState(false)
  const loc   = useLocation()
  const title = PAGE_TITLES[loc.pathname] || 'TrendPulse'
  const isAdmin = session?.role === 'admin'

  const close = () => setOpen(false)

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      <div className={`sidebar-overlay${open ? ' open' : ''}`} onClick={close} />

      {/* Hamburger */}
      <button className="hamburger" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">
        <span /><span /><span />
      </button>

      {/* Sidebar */}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="sidebar-logo">
          <h1>TREND<br />PULSE</h1>
          <div className="live-tag">
            <span className="pulse-dot" />
            Live Analytics
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-label">Navigation</div>
          {NAV.map(({ to, Icon, label }) => {
            if (to === '/admin' && !isAdmin) return null
            return (
              <NavLink
                key={to} to={to} onClick={close}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <span className="nav-icon"><Icon /></span>
                {label}
              </NavLink>
            )
          })}

          <div className="nav-label" style={{ marginTop: 14 }}>Live Metrics</div>
          <div className="sidebar-stats">
            {PLATFORM_BARS.map(p => (
              <div key={p.label} className="stat-row">
                <div className="stat-row-header">
                  <span>{p.label}</span>
                  <span style={{ color: p.color }}>{p.val}</span>
                </div>
                <div className="progress">
                  <div className="progress-fill" style={{ width: p.pct, background: `linear-gradient(90deg,${p.color}88,${p.color})` }} />
                </div>
              </div>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          {session && (
            <div className="user-chip">
              <strong>{session.username}</strong>
              <span style={{ color: 'var(--muted)', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', marginLeft: 6 }}>
                {session.role}
              </span>
            </div>
          )}
          <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '8px' }} onClick={onLogout}>
            <IcLogout /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <header className="top-header">
          <div className="header-title">{title}</div>
          <div className="header-right">
            <span className="hbadge"><span className="dot" />LIVE</span>
            {isAdmin && <span className="hbadge admin">ADMIN</span>}
            <span className="hdate">
              {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </header>

        <main className="page">{children}</main>
      </div>
    </div>
  )
}
