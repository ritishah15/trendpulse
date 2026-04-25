import React, { useState, useEffect } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { IcReport, IcDownload, IcRefresh, IcBot, IcSpin, IcCheck } from '../icons'
import { apiGenerateReport, apiReportHistory } from '../api'

const WEEK_LINE = [
  { d:'Day 1', v:12400 },{ d:'Day 2', v:15800 },{ d:'Day 3', v:11200 },
  { d:'Day 4', v:18900 },{ d:'Day 5', v:22100 },{ d:'Day 6', v:19600 },{ d:'Day 7', v:16300 },
]

const PLAT_BADGE = { Twitter:'cyan', Instagram:'pink', TikTok:'purple', Reddit:'green', YouTube:'orange' }

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'rgba(5,10,25,0.96)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:10, padding:'10px 14px' }}>
      <p style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--cyan)', marginBottom:6 }}>{label}</p>
      {payload.map(p => <div key={p.name} style={{ fontSize:11, color:'#aac', marginBottom:2 }}>{p.name}: <span style={{ color:'#fff' }}>{p.value?.toLocaleString()}</span></div>)}
    </div>
  )
}

const BigChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" width="52" height="52" style={{ opacity:.35, color:'var(--cyan)' }}>
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
)

export default function Reports({ session }) {
  const [report, setReport]   = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoad]    = useState(false)
  const [period, setPeriod]   = useState('7d')

  useEffect(() => {
    apiReportHistory()
      .then(setHistory)
      .catch(() => {})
  }, [])

  const generate = async () => {
    setLoad(true)
    try {
      const d = await apiGenerateReport(period)
      setReport(d)
      setHistory(prev => [d, ...prev].slice(0, 10))
    } catch {
      // Demo fallback
      setReport({
        generated_at: new Date().toISOString(),
        period,
        total_trends:     284,
        total_mentions:   30400000,
        top_trend:        '#AIRevolution',
        platforms_monitored: 5,
        avg_sentiment:    72,
        summary: 'Analysis indicates a surge in AI and tech-related content across all monitored platforms. TikTok leads in virality velocity while Instagram shows the highest average positive sentiment. Cross-platform engagement rose by 12.4% compared to the prior period. Negative sentiment spikes were recorded on Reddit and Twitter around tech sector topics.',
        top_trends: [
          { topic:'#AIRevolution',   platform:'Twitter',   mentions:842000,  peak_hour:'16:00', sentiment:72 },
          { topic:'#AIArt',          platform:'TikTok',    mentions:1240000, peak_hour:'20:00', sentiment:80 },
          { topic:'#TechTrends2025', platform:'Instagram', mentions:631000,  peak_hour:'14:00', sentiment:78 },
          { topic:'#CryptoWave',     platform:'TikTok',    mentions:524000,  peak_hour:'22:00', sentiment:45 },
          { topic:'#ViralChallenge', platform:'TikTok',    mentions:980000,  peak_hour:'18:00', sentiment:65 },
        ],
      })
    }
    setLoad(false)
  }

  const metaItems = report ? [
    { l:'Total Trends',  v:report.total_trends,           c:'var(--cyan)'   },
    { l:'Total Mentions',v:((report.total_mentions||0)/1e6).toFixed(1)+'M', c:'var(--purple)' },
    { l:'Top Trend',     v:report.top_trend,              c:'var(--pink)',  sm:true },
    { l:'Platforms',     v:report.platforms_monitored,    c:'var(--orange)' },
    { l:'Avg Sentiment', v:(report.avg_sentiment||0)+'%', c:'var(--green)'  },
    { l:'Period',        v:report.period,                 c:'#e0f4ff',     sm:true },
  ] : []

  return (
    <div>
      <div className="page-head">
        <h2>Intelligence Reports</h2>
        <p>Generate AI-analyzed trend reports with platform comparison and export — FR-7</p>
      </div>

      {!report ? (
        <div style={{ display:'grid', gridTemplateColumns:'1fr', gap:14 }}>
          {/* Generate card */}
          <div className="card" style={{ textAlign:'center', padding:'52px 32px' }}>
            <div style={{ display:'flex', justifyContent:'center', marginBottom:16 }}><BigChartIcon /></div>
            <h3 style={{ fontFamily:'Orbitron', fontSize:17, color:'var(--cyan)', marginBottom:10 }}>Generate Trend Report</h3>
            <p style={{ color:'var(--muted)', marginBottom:24, maxWidth:380, margin:'0 auto 24px', fontSize:14, lineHeight:1.6 }}>
              Comprehensive AI-analyzed report covering trending topics, platform comparisons, sentiment breakdown and viral patterns.
            </p>
            <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap', marginBottom:16 }}>
              <select className="form-select" style={{ width:'auto', minWidth:120 }} value={period} onChange={e => setPeriod(e.target.value)}>
                <option value="24h">Last 24h</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
              <button className="btn btn-primary" onClick={generate} disabled={loading} style={{ fontSize:13, padding:'10px 24px' }}>
                {loading
                  ? <><IcSpin style={{ width:13, height:13, stroke:'#000' }} className="spinning" /> Generating...</>
                  : <><IcReport style={{ width:13, height:13, stroke:'#000' }} /> Generate Report</>}
              </button>
            </div>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="card">
              <div className="chart-title">Report History</div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Generated At</th><th>Period</th><th>Trends</th><th>Avg Sentiment</th><th>By</th></tr></thead>
                  <tbody>
                    {history.map((r,i) => (
                      <tr key={i}>
                        <td style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--muted)' }}>{new Date(r.generated_at).toLocaleString()}</td>
                        <td><span className="badge badge-cyan">{r.period}</span></td>
                        <td style={{ fontFamily:'Space Mono', fontSize:11 }}>{r.total_trends||'—'}</td>
                        <td style={{ fontFamily:'Space Mono', fontSize:11, color:'var(--green)' }}>{r.avg_sentiment||'—'}%</td>
                        <td style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--muted)' }}>{r.generated_by||session?.username}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Report header */}
          <div className="card" style={{ marginBottom:14, background:'linear-gradient(135deg,rgba(0,245,255,0.05),rgba(139,92,246,0.05))' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12, marginBottom:14 }}>
              <div>
                <div style={{ fontFamily:'Orbitron', fontSize:16, color:'var(--cyan)', marginBottom:5 }}>Weekly Intelligence Report</div>
                <div style={{ color:'var(--muted)', fontSize:11, fontFamily:'Space Mono' }}>
                  {report.period} &nbsp;·&nbsp; Generated {new Date(report.generated_at).toLocaleString()}
                </div>
              </div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                <button className="btn btn-outline btn-sm" onClick={() => setReport(null)}>
                  <IcRefresh style={{ width:11, height:11 }} /> New Report
                </button>
                <button className="btn btn-primary btn-sm">
                  <IcDownload style={{ width:11, height:11, stroke:'#000' }} /> Export
                </button>
              </div>
            </div>

            <div className="divider" />

            <div className="grid-6col" style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:12 }}>
              {metaItems.map(item => (
                <div key={item.l} style={{ textAlign:'center' }}>
                  <div style={{ fontFamily: item.sm?'Rajdhani':'Orbitron', fontSize: item.sm?13:22, fontWeight:700, color:item.c, marginBottom:3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {item.v}
                  </div>
                  <div style={{ fontSize:9, color:'var(--muted)', fontFamily:'Space Mono', letterSpacing:1, textTransform:'uppercase' }}>{item.l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="chart-grid">
            {/* Area chart */}
            <div className="card col-full">
              <div className="chart-title">7-Day Mention Trend</div>
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={WEEK_LINE}>
                  <defs>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#00f5ff" stopOpacity={.25}/>
                      <stop offset="95%" stopColor="#00f5ff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
                  <XAxis dataKey="d" tick={{ fill:'#7899bb', fontSize:10, fontFamily:'Space Mono' }} axisLine={false} tickLine={false} />
                  <YAxis              tick={{ fill:'#7899bb', fontSize:10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<Tip />} />
                  <Area type="monotone" dataKey="v" name="Mentions" stroke="#00f5ff" fill="url(#rg)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* AI Summary */}
            <div className="card">
              <div className="chart-title" style={{ color:'#a78bfa' }}><IcBot style={{ width:13, height:13 }} /> AI Analysis Summary</div>
              <div style={{ background:'rgba(139,92,246,0.05)', border:'1px solid rgba(139,92,246,0.12)', borderRadius:10, padding:'14px', fontSize:13, lineHeight:1.8, color:'#c4d4e8', marginBottom:12 }}>
                {report.summary}
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:7 }}>
                <span className="badge badge-green"><IcCheck style={{ width:9, height:9 }} /> Positive Trend</span>
                <span className="badge badge-cyan">5 Platforms</span>
                <span className="badge badge-pink">Viral Events</span>
              </div>
            </div>

            {/* Top trends */}
            <div className="card">
              <div className="chart-title">Top Trends This Period</div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Topic</th><th>Platform</th><th>Mentions</th><th>Peak</th><th>Snt</th></tr></thead>
                  <tbody>
                    {(report.top_trends||[]).map((t,i) => (
                      <tr key={t.topic||i}>
                        <td style={{ fontFamily:'Space Mono', fontSize:11, color:'var(--cyan)' }}>{t.topic}</td>
                        <td><span className={`badge badge-${PLAT_BADGE[t.platform]||'cyan'}`}>{t.platform}</span></td>
                        <td style={{ fontFamily:'Space Mono', fontSize:11 }}>{((t.mentions||0)/1000).toFixed(0)}K</td>
                        <td style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--muted)' }}>{t.peak_hour||'—'}</td>
                        <td style={{ fontFamily:'Space Mono', fontSize:11, color:(t.sentiment||0)>=60?'var(--green)':'var(--orange)' }}>
                          {Math.round(t.sentiment||0)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
