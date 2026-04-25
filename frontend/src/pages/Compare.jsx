import React, { useState, useEffect } from 'react'
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  RadialBarChart, RadialBar, BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts'
import { IcLink, IcPieChart, IcZap } from '../icons'
import { apiCompare, apiGetEngagement } from '../api'

const COLORS = {
  Twitter:'#00f5ff', TikTok:'#8b5cf6', Instagram:'#ff006e', YouTube:'#ffd60a', Reddit:'#39ff14'
}
const ORDER = ['Twitter','TikTok','Instagram','YouTube','Reddit']

const FALLBACK_CMP = [
  { _id:'TikTok',    totalMentions:10920000, avgSentiment:75, avgVelocity:94, trendCount:5 },
  { _id:'Twitter',   totalMentions:7840000,  avgSentiment:68, avgVelocity:88, trendCount:5 },
  { _id:'Instagram', totalMentions:6240000,  avgSentiment:82, avgVelocity:76, trendCount:5 },
  { _id:'YouTube',   totalMentions:3480000,  avgSentiment:79, avgVelocity:65, trendCount:5 },
  { _id:'Reddit',    totalMentions:1920000,  avgSentiment:55, avgVelocity:52, trendCount:5 },
]
const SENTIMENT_DATA = [
  { name:'Twitter',   positive:68, neutral:18, negative:14 },
  { name:'TikTok',    positive:75, neutral:15, negative:10 },
  { name:'Instagram', positive:82, neutral:12, negative: 6 },
  { name:'YouTube',   positive:71, neutral:16, negative:13 },
  { name:'Reddit',    positive:55, neutral:20, negative:25 },
]

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'rgba(5,10,25,0.96)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:10, padding:'10px 14px' }}>
      <p style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--cyan)', marginBottom:6 }}>{label || payload[0]?.name}</p>
      {payload.map(p => (
        <div key={p.name} style={{ fontSize:11, color:'#aac', marginBottom:2 }}>
          {p.name}: <span style={{ color:'#fff' }}>{typeof p.value==='number' ? p.value.toLocaleString() : p.value}</span>
        </div>
      ))}
    </div>
  )
}

const PieLbl = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.06) return null
  const R = Math.PI / 180, r = innerRadius + (outerRadius - innerRadius) * 0.5
  return (
    <text x={cx + r*Math.cos(-midAngle*R)} y={cy + r*Math.sin(-midAngle*R)}
      fill="white" textAnchor="middle" dominantBaseline="central" fontSize={10} fontFamily="Space Mono" fontWeight={600}>
      {`${(percent*100).toFixed(0)}%`}
    </text>
  )
}

function PlatInitial({ name, color }) {
  return (
    <div style={{ width:34, height:34, borderRadius:9, background:`${color}18`, border:`1px solid ${color}40`, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Orbitron', fontSize:11, fontWeight:700, color, flexShrink:0 }}>
      {name.slice(0,2).toUpperCase()}
    </div>
  )
}

export default function Compare({ session }) {
  const [cmpData, setCmp] = useState(FALLBACK_CMP)
  const [loading, setLoad] = useState(true)

  useEffect(() => {
    apiCompare()
      .then(d => { if(d.length) setCmp(d) })
      .catch(() => {})
      .finally(() => setLoad(false))
  }, [])

  const pieData = cmpData.map(p => ({ name: p._id, value: p.totalMentions, color: COLORS[p._id]||'#888' }))
  const radData = cmpData.map(p => ({ name: p._id, velocity: p.avgVelocity, fill: COLORS[p._id]||'#888' }))

  const handleTest = () => {
    apiCompare()
      .then(d => alert(JSON.stringify(d, null, 2)))
      .catch(() => alert('Backend offline — demo mode active'))
  }

  return (
    <div>
      <div className="page-head">
        <h2>Platform Intelligence</h2>
        <p>Cross-platform comparison, market share and engagement analytics — FR-3, FR-4</p>
      </div>

      {/* Platform stat cards */}
      <div className="grid-5col" style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:13, marginBottom:18 }}>
        {cmpData.map(p => {
          const color = COLORS[p._id] || '#888'
          return (
            <div key={p._id} className="card" style={{ padding:'15px 13px', borderColor: color+'22' }}>
              <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:11 }}>
                <PlatInitial name={p._id} color={color} />
                <span style={{ fontFamily:'Orbitron', fontSize:11, color, fontWeight:700 }}>{p._id}</span>
              </div>
              {[
                { l:'Mentions', v: ((p.totalMentions||0)/1000000).toFixed(1)+'M' },
                { l:'Trends',   v: p.trendCount||0 },
                { l:'Sentiment',v: (p.avgSentiment||0)+'%' },
                { l:'Velocity', v: (p.avgVelocity||0) },
              ].map(row => (
                <div key={row.l} style={{ display:'flex', justifyContent:'space-between', marginBottom:5, fontSize:12 }}>
                  <span style={{ color:'var(--muted)' }}>{row.l}</span>
                  <span style={{ color: row.l==='Sentiment'&&(p.avgSentiment||0)>=70 ? 'var(--green)' : '#e0f4ff', fontFamily:'Space Mono', fontSize:10 }}>{row.v}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <div className="chart-grid">
        {/* Pie — mention share */}
        <div className="card">
          <div className="chart-title"><IcPieChart style={{ width:13, height:13 }} /> Mention Market Share</div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={100}
                paddingAngle={3} dataKey="value" labelLine={false} label={PieLbl}>
                {pieData.map((e,i) => (
                  <Cell key={i} fill={e.color} stroke="rgba(0,0,0,0.3)" strokeWidth={2}
                    style={{ filter:`drop-shadow(0 0 5px ${e.color}70)` }} />
                ))}
              </Pie>
              <Tooltip content={<Tip />} />
              <Legend formatter={(v,e) => <span style={{ color:e.color, fontFamily:'Space Mono', fontSize:10 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Radial — velocity */}
        <div className="card">
          <div className="chart-title"><IcZap style={{ width:13, height:13 }} /> Virality Velocity Score</div>
          <ResponsiveContainer width="100%" height={260}>
            <RadialBarChart cx="50%" cy="50%" innerRadius={28} outerRadius={112}
              data={radData} startAngle={90} endAngle={-270}>
              <RadialBar dataKey="velocity" cornerRadius={5}
                label={{ position:'insideStart', fill:'#fff', fontSize:9, fontFamily:'Space Mono' }} />
              <Tooltip content={<Tip />} />
              <Legend iconSize={9} formatter={(v,e) => <span style={{ color:e.payload?.fill, fontFamily:'Space Mono', fontSize:10 }}>{e.payload?.name}</span>} />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>

        {/* Stacked sentiment */}
        <div className="card col-full">
          <div className="chart-title">Sentiment Distribution by Platform</div>
          <ResponsiveContainer width="100%" height={225}>
            <BarChart data={SENTIMENT_DATA} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" horizontal={false} />
              <XAxis type="number" tick={{ fill:'#7899bb', fontSize:10, fontFamily:'Space Mono' }} axisLine={false} tickLine={false} domain={[0,100]} unit="%" />
              <YAxis type="category" dataKey="name" tick={{ fill:'#e0f4ff', fontSize:12, fontFamily:'Rajdhani', fontWeight:600 }} axisLine={false} tickLine={false} width={75} />
              <Tooltip content={<Tip />} />
              <Bar dataKey="positive" name="Positive %" stackId="a" fill="#39ff14" />
              <Bar dataKey="neutral"  name="Neutral %"  stackId="a" fill="#ffd60a" />
              <Bar dataKey="negative" name="Negative %" stackId="a" fill="#ff006e" radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* API preview */}
      <div className="card card-pink" style={{ marginTop:4 }}>
        <div className="chart-title" style={{ color:'var(--pink)' }}>API Response — /api/compare</div>
        <pre className="code-block">
{`[
  { "_id": "TikTok",    "totalMentions": 10920000, "avgSentiment": 75.0, "avgVelocity": 94.0 },
  { "_id": "Twitter",   "totalMentions":  7840000, "avgSentiment": 68.0, "avgVelocity": 88.0 },
  { "_id": "Instagram", "totalMentions":  6240000, "avgSentiment": 82.0, "avgVelocity": 76.0 },
  { "_id": "YouTube",   "totalMentions":  3480000, "avgSentiment": 79.0, "avgVelocity": 65.0 },
  { "_id": "Reddit",    "totalMentions":  1920000, "avgSentiment": 55.0, "avgVelocity": 52.0 }
]`}
        </pre>
        <div style={{ marginTop:10 }}>
          <button className="btn btn-outline" style={{ fontSize:12 }} onClick={handleTest}>
            <IcLink style={{ width:12, height:12 }} /> Test Live Endpoint
          </button>
        </div>
      </div>
    </div>
  )
}
