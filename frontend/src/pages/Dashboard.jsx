import React, { useState, useEffect } from 'react'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { IcGlobe, IcHash, IcZap, IcTrends, IcArrowUp, IcArrowDown } from '../icons'
import { apiGetDashboard } from '../api'

/* ── Static chart data (engagement over 24h, weekly) ── */
const ENG_DATA = [
  { t:'00:00', tw:1200, ig:800,  tt:2100, rd:400  },
  { t:'04:00', tw:900,  ig:600,  tt:1800, rd:300  },
  { t:'08:00', tw:2400, ig:1800, tt:3200, rd:900  },
  { t:'12:00', tw:3800, ig:3200, tt:5100, rd:1600 },
  { t:'16:00', tw:4200, ig:3600, tt:5800, rd:1800 },
  { t:'20:00', tw:5100, ig:4800, tt:7200, rd:2100 },
  { t:'23:59', tw:3900, ig:3100, tt:5400, rd:1400 },
]
const WEEK_DATA = [
  { d:'Mon', mentions:12400, viral:3 },
  { d:'Tue', mentions:15800, viral:5 },
  { d:'Wed', mentions:11200, viral:2 },
  { d:'Thu', mentions:18900, viral:7 },
  { d:'Fri', mentions:22100, viral:9 },
  { d:'Sat', mentions:19600, viral:6 },
  { d:'Sun', mentions:16300, viral:4 },
]

const PLAT_COLORS = { Twitter:'#00f5ff', Instagram:'#ff006e', TikTok:'#8b5cf6', Reddit:'#39ff14', YouTube:'#ffd60a' }
const PLAT_BADGE  = { Twitter:'cyan', Instagram:'pink', TikTok:'purple', Reddit:'green', YouTube:'orange' }

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'rgba(5,10,25,0.96)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:10, padding:'10px 14px' }}>
      <p style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--cyan)', marginBottom:7 }}>{label}</p>
      {payload.map(p => (
        <div key={p.name} style={{ display:'flex', alignItems:'center', gap:7, marginBottom:3 }}>
          <span style={{ width:7, height:7, borderRadius:'50%', background:p.color, display:'block', flexShrink:0 }} />
          <span style={{ fontSize:11, color:'#aac' }}>{p.name}:</span>
          <span style={{ fontSize:11, color:'#fff', fontWeight:600 }}>{p.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  )
}

function StatCard({ Icon, targetVal, label, change, positive, color, bg }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    const n = parseInt(String(targetVal).replace(/\D/g,''))
    if (!n) return
    let cur = 0; const step = n / 40
    const t = setInterval(() => {
      cur += step
      if (cur >= n) { setVal(n); clearInterval(t) }
      else setVal(Math.floor(cur))
    }, 28)
    return () => clearInterval(t)
  }, [targetVal])

  const fmt = n => n >= 1e6 ? (n/1e6).toFixed(1)+'M' : n >= 1000 ? (n/1000).toFixed(1)+'K' : String(n)

  return (
    <div className="stat-card" style={{ borderColor: color + '22' }}>
      <div className="glow-bar" style={{ background:`linear-gradient(90deg,${color},transparent)` }} />
      <div className="stat-icon" style={{ background:bg, color }}>
        <Icon style={{ width:18, height:18 }} />
      </div>
      <div className="stat-val" style={{ color }}>{fmt(val)}</div>
      <div className="stat-lbl">{label}</div>
      <div className="stat-chg" style={{ color: positive ? 'var(--green)' : 'var(--pink)' }}>
        {positive
          ? <IcArrowUp  style={{ width:11, height:11 }} />
          : <IcArrowDown style={{ width:11, height:11 }} />}
        {change} this week
      </div>
    </div>
  )
}

/* ── Fallback data when backend is offline ── */
const FALLBACK = {
  total_mentions:   7200000,
  total_trends:     284,
  avg_virality:     91,
  platforms_active: 5,
  top_trends: [
    { topic:'#AIRevolution',   platform:'Twitter',   mentions:842000,  sentiment:72, velocity:94 },
    { topic:'#TechTrends2025', platform:'Instagram', mentions:631000,  sentiment:78, velocity:76 },
    { topic:'#CryptoWave',     platform:'TikTok',    mentions:524000,  sentiment:45, velocity:88 },
    { topic:'#ClimateAction',  platform:'Reddit',    mentions:418000,  sentiment:81, velocity:52 },
    { topic:'#MetaverseLive',  platform:'Twitter',   mentions:389000,  sentiment:62, velocity:60 },
  ],
}

export default function Dashboard({ session }) {
  const [data, setData]   = useState(FALLBACK)
  const [loading, setLoad] = useState(true)

  useEffect(() => {
    apiGetDashboard()
      .then(d => setData(d))
      .catch(() => setData(FALLBACK))
      .finally(() => setLoad(false))
  }, [])

  const trends = data.top_trends || []

  return (
    <div>
      <div className="page-head">
        <h2>Live Intelligence Hub</h2>
        <p>Real-time social media trend monitoring across all platforms — FR-2, FR-3, FR-6</p>
      </div>

      {/* Stat cards */}
      <div className="stat-grid">
        <StatCard Icon={IcGlobe}  targetVal={data.total_mentions}   label="Total Mentions"  change="12.4%" positive color="var(--cyan)"   bg="rgba(0,245,255,0.09)" />
        <StatCard Icon={IcHash}   targetVal={data.total_trends}     label="Trending Topics" change="8.2%"  positive color="var(--pink)"   bg="rgba(255,0,110,0.09)" />
        <StatCard Icon={IcZap}    targetVal={data.avg_virality}     label="Avg Virality"    change="5.7%"  positive color="var(--purple)" bg="rgba(139,92,246,0.09)" />
        <StatCard Icon={IcTrends} targetVal={data.platforms_active} label="Platforms Live"  change="0%"    positive color="var(--green)"  bg="rgba(57,255,20,0.09)" />
      </div>

      {/* Charts */}
      <div className="chart-grid">
        {/* 24h engagement area */}
        <div className="card col-full">
          <div className="chart-title">Engagement Heatmap — 24h</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={ENG_DATA}>
              <defs>
                {[['tw','#00f5ff'],['ig','#ff006e'],['tt','#8b5cf6'],['rd','#39ff14']].map(([id,c]) => (
                  <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={c} stopOpacity={.26}/>
                    <stop offset="95%" stopColor={c} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
              <XAxis dataKey="t"  tick={{ fill:'#7899bb', fontSize:10, fontFamily:'Space Mono' }} axisLine={false} tickLine={false} />
              <YAxis              tick={{ fill:'#7899bb', fontSize:10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<Tip />} />
              <Legend wrapperStyle={{ fontSize:11, fontFamily:'Rajdhani', color:'#7899bb' }} />
              <Area type="monotone" dataKey="tw" name="Twitter"   stroke="#00f5ff" fill="url(#tw)" strokeWidth={2} />
              <Area type="monotone" dataKey="ig" name="Instagram" stroke="#ff006e" fill="url(#ig)" strokeWidth={2} />
              <Area type="monotone" dataKey="tt" name="TikTok"    stroke="#8b5cf6" fill="url(#tt)" strokeWidth={2} />
              <Area type="monotone" dataKey="rd" name="Reddit"    stroke="#39ff14" fill="url(#rd)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly bar */}
        <div className="card">
          <div className="chart-title">Weekly Mention Volume</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={WEEK_DATA}>
              <defs>
                <linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#00f5ff"/>
                  <stop offset="100%" stopColor="#8b5cf6"/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
              <XAxis dataKey="d" tick={{ fill:'#7899bb', fontSize:10, fontFamily:'Space Mono' }} axisLine={false} tickLine={false} />
              <YAxis              tick={{ fill:'#7899bb', fontSize:10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<Tip />} />
              <Bar dataKey="mentions" name="Mentions" fill="url(#bg1)" radius={[4,4,0,0]} />
              <Bar dataKey="viral"    name="Viral"    fill="#ff006e"   radius={[4,4,0,0]} opacity={.8} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Virality line */}
        <div className="card">
          <div className="chart-title">Virality Trend</div>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={WEEK_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
              <XAxis dataKey="d" tick={{ fill:'#7899bb', fontSize:10, fontFamily:'Space Mono' }} axisLine={false} tickLine={false} />
              <YAxis              tick={{ fill:'#7899bb', fontSize:10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<Tip />} />
              <Line type="monotone" dataKey="viral" name="Viral Events" stroke="#39ff14" strokeWidth={2} dot={{ fill:'#39ff14', r:3, strokeWidth:0 }} activeDot={{ r:5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top trends table */}
      <div className="card">
        <div className="chart-title">Top Trending Topics</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>#</th><th>Topic</th><th>Platform</th><th>Mentions</th><th>Sentiment</th><th>Velocity</th><th>Status</th></tr>
            </thead>
            <tbody>
              {trends.map((t, i) => (
                <tr key={t.topic || i}>
                  <td style={{ fontFamily:'Space Mono', fontSize:11, color:'var(--muted)' }}>{String(i+1).padStart(2,'0')}</td>
                  <td style={{ fontFamily:'Space Mono', fontSize:12, color:'var(--cyan)', fontWeight:600 }}>{t.topic}</td>
                  <td><span className={`badge badge-${PLAT_BADGE[t.platform] || 'cyan'}`}>{t.platform}</span></td>
                  <td style={{ fontFamily:'Space Mono', fontSize:12 }}>{(t.mentions||0).toLocaleString()}</td>
                  <td style={{ fontFamily:'Space Mono', fontSize:11, color: (t.sentiment||0)>=70?'var(--green)':(t.sentiment||0)>=40?'var(--cyan)':'var(--pink)' }}>
                    {Math.round(t.sentiment||0)}%
                  </td>
                  <td style={{ fontFamily:'Space Mono', fontSize:11, color:'var(--purple)' }}>{Math.round(t.velocity||0)}</td>
                  <td>
                    {(t.velocity||0) > 75
                      ? <span className="badge badge-pink">Rising</span>
                      : <span className="badge badge-purple">Stable</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
