import React, { useState, useEffect, useCallback } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts'
import { IcSearch, IcZap, IcFilter, IcTag, IcSpin, IcTwitter, IcCamera, IcMusic, IcMessage, IcVideo } from '../icons'
import { apiGetTrends } from '../api'

const PLATFORMS = [
  { name:'All',       Icon:IcFilter  },
  { name:'Twitter',   Icon:IcTwitter },
  { name:'Instagram', Icon:IcCamera  },
  { name:'TikTok',    Icon:IcMusic   },
  { name:'Reddit',    Icon:IcMessage },
  { name:'YouTube',   Icon:IcVideo   },
]

const FALLBACK = {
  Twitter:   [
    { topic:'#AIRevolution', platform:'Twitter',   mentions:842000,  sentiment:72, velocity:94 },
    { topic:'#Web3Future',   platform:'Twitter',   mentions:631000,  sentiment:58, velocity:76 },
    { topic:'#ClimateNow',   platform:'Twitter',   mentions:524000,  sentiment:81, velocity:62 },
    { topic:'#TechLayoffs',  platform:'Twitter',   mentions:418000,  sentiment:24, velocity:88 },
    { topic:'#SpaceX',       platform:'Twitter',   mentions:389000,  sentiment:68, velocity:55 },
  ],
  Instagram: [
    { topic:'#BeautyTech',     platform:'Instagram', mentions:712000,  sentiment:88, velocity:70 },
    { topic:'#FitnessTrend',   platform:'Instagram', mentions:598000,  sentiment:91, velocity:65 },
    { topic:'#TravelVibes',    platform:'Instagram', mentions:476000,  sentiment:79, velocity:58 },
    { topic:'#FoodTech',       platform:'Instagram', mentions:361000,  sentiment:85, velocity:44 },
    { topic:'#SustainFashion', platform:'Instagram', mentions:288000,  sentiment:76, velocity:38 },
  ],
  TikTok:    [
    { topic:'#AIArt',          platform:'TikTok', mentions:1240000, sentiment:80, velocity:98 },
    { topic:'#ViralChallenge', platform:'TikTok', mentions:980000,  sentiment:65, velocity:92 },
    { topic:'#TechHack',       platform:'TikTok', mentions:760000,  sentiment:74, velocity:86 },
    { topic:'#CryptoTok',      platform:'TikTok', mentions:540000,  sentiment:45, velocity:78 },
    { topic:'#GamingLive',     platform:'TikTok', mentions:420000,  sentiment:82, velocity:70 },
  ],
  Reddit:    [
    { topic:'r/AIDiscussion',   platform:'Reddit', mentions:384000, sentiment:69, velocity:52 },
    { topic:'r/TechNews',       platform:'Reddit', mentions:298000, sentiment:71, velocity:48 },
    { topic:'r/Futurology',     platform:'Reddit', mentions:246000, sentiment:77, velocity:44 },
    { topic:'r/Cryptocurrency', platform:'Reddit', mentions:198000, sentiment:38, velocity:60 },
    { topic:'r/Privacy',        platform:'Reddit', mentions:162000, sentiment:55, velocity:40 },
  ],
  YouTube:   [
    { topic:'AI Tutorials',    platform:'YouTube', mentions:920000, sentiment:84, velocity:72 },
    { topic:'Tech Reviews',    platform:'YouTube', mentions:740000, sentiment:79, velocity:66 },
    { topic:'Cybersecurity',   platform:'YouTube', mentions:560000, sentiment:72, velocity:58 },
    { topic:'Coding Streams',  platform:'YouTube', mentions:420000, sentiment:88, velocity:50 },
    { topic:'Startup Stories', platform:'YouTube', mentions:310000, sentiment:76, velocity:46 },
  ],
}

const sentColor = s => s>=70?'var(--green)':s>=50?'var(--cyan)':s>=35?'var(--orange)':'var(--pink)'

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'rgba(5,10,25,0.96)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:10, padding:'10px 14px' }}>
      <p style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--cyan)', marginBottom:6 }}>{label}</p>
      {payload.map(p => (
        <div key={p.name} style={{ fontSize:11, color:'#aac', marginBottom:2 }}>
          {p.name}: <span style={{ color:'#fff', fontWeight:600 }}>{p.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  )
}

export default function Trends({ session }) {
  const [platform, setPlat] = useState('All')
  const [search, setSearch] = useState('')
  const [sortBy, setSort]   = useState('mentions')
  const [trends, setTrends] = useState([])
  const [loading, setLoad]  = useState(false)

  const fetchTrends = useCallback(async () => {
    setLoad(true)
    const params = { limit: 20, sort_by: sortBy }
    if (platform !== 'All') params.platform = platform
    if (search.trim()) params.keyword = search.trim()
    try {
      const d = await apiGetTrends(params)
      setTrends(d.trends || [])
    } catch {
      // Fallback to static data
      const base = platform === 'All'
        ? Object.values(FALLBACK).flat()
        : (FALLBACK[platform] || [])
      const filtered = search
        ? base.filter(t => t.topic.toLowerCase().includes(search.toLowerCase()))
        : base
      setTrends(filtered.sort((a,b) => (b[sortBy]||0) - (a[sortBy]||0)).slice(0,10))
    }
    setLoad(false)
  }, [platform, search, sortBy])

  useEffect(() => {
    const t = setTimeout(fetchTrends, 400)
    return () => clearTimeout(t)
  }, [fetchTrends])

  const radarData = trends.slice(0,5).map(t => ({
    topic:     (t.topic||'').replace('#','').replace('r/','').slice(0,10),
    mentions:  Math.round((t.mentions||0)/10000),
    sentiment: Math.round(t.sentiment||0),
    velocity:  Math.round(t.velocity||0),
  }))

  const barData = trends.slice(0,5).map(t => ({
    topic:     (t.topic||'').replace('#','').replace('r/','').slice(0,12),
    mentions:  t.mentions||0,
    sentiment: t.sentiment||0,
  }))

  const maxMentions = Math.max(...trends.map(t => t.mentions||1), 1)

  return (
    <div>
      <div className="page-head">
        <h2>Trend Analyzer</h2>
        <p>Detect, rank and analyze trending topics in real time — FR-2, FR-4, FR-5</p>
      </div>

      {/* Controls */}
      <div className="card" style={{ marginBottom:14 }}>
        <div className="chart-title">Platform &amp; Search Filter</div>
        <div className="plat-btns">
          {PLATFORMS.map(({ name, Icon }) => (
            <button key={name} className={`plat-btn${platform===name?' active':''}`}
              onClick={() => setPlat(name)}>
              <Icon style={{ width:13, height:13 }} /> {name}
            </button>
          ))}
        </div>

        <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
          <div className="search-wrap" style={{ flex:1 }}>
            <span className="search-icon"><IcSearch /></span>
            <input className="form-input" placeholder={`Search ${platform} trends...`}
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <select className="form-select" style={{ width:'auto', minWidth:140 }}
            value={sortBy} onChange={e => setSort(e.target.value)}>
            <option value="mentions">Sort: Mentions</option>
            <option value="velocity">Sort: Velocity</option>
            <option value="sentiment">Sort: Sentiment</option>
          </select>

          <button className="btn btn-primary" onClick={fetchTrends} disabled={loading}>
            {loading
              ? <><IcSpin style={{ width:13, height:13, stroke:'#000' }} className="spinning" /> Analyzing...</>
              : <><IcZap  style={{ width:13, height:13, stroke:'#000' }} /> Analyze</>
            }
          </button>
        </div>
      </div>

      <div className="chart-grid">
        {/* Ranked list */}
        <div className="card">
          <div className="chart-title">Ranked Trends {platform !== 'All' ? `— ${platform}` : ''}</div>
          {trends.length === 0 && !loading && (
            <p style={{ color:'var(--muted)', fontSize:13, padding:'12px 0' }}>No trends match your filters.</p>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
            {trends.slice(0,8).map((t,i) => (
              <div key={t._id||t.topic||i}
                style={{ background:'rgba(0,0,0,0.2)', border:'1px solid rgba(255,255,255,0.05)', borderRadius:10, padding:'12px 14px', display:'flex', alignItems:'center', gap:12, transition:'border-color .2s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor='rgba(0,245,255,0.18)'}
                onMouseLeave={e => e.currentTarget.style.borderColor='rgba(255,255,255,0.05)'}
              >
                <span style={{ fontFamily:'Orbitron', fontSize:12, color:'var(--muted)', minWidth:22 }}>
                  {String(i+1).padStart(2,'0')}
                </span>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontFamily:'Space Mono', fontSize:11, color:'var(--cyan)', marginBottom:5, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {t.topic}
                  </div>
                  <div className="progress"><div className="progress-fill" style={{ width:`${((t.mentions||0)/maxMentions)*100}%` }} /></div>
                </div>
                <div style={{ textAlign:'right', flexShrink:0 }}>
                  <div style={{ fontFamily:'Space Mono', fontSize:11, color:'#fff' }}>{((t.mentions||0)/1000).toFixed(0)}K</div>
                  <div style={{ fontSize:10, color:sentColor(t.sentiment||0), marginTop:2 }}>Snt {Math.round(t.sentiment||0)}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Radar */}
        <div className="card">
          <div className="chart-title">Topic Metrics Radar</div>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(0,245,255,0.1)" />
              <PolarAngleAxis dataKey="topic" tick={{ fill:'#7899bb', fontSize:9, fontFamily:'Space Mono' }} />
              <PolarRadiusAxis tick={{ fill:'#7899bb', fontSize:8 }} />
              <Tooltip content={<Tip />} />
              <Radar name="Mentions (10K)" dataKey="mentions"  stroke="#00f5ff" fill="#00f5ff" fillOpacity={.13} strokeWidth={2} />
              <Radar name="Sentiment"      dataKey="sentiment" stroke="#ff006e" fill="#ff006e" fillOpacity={.09} strokeWidth={2} />
              <Radar name="Velocity"       dataKey="velocity"  stroke="#39ff14" fill="#39ff14" fillOpacity={.09} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Bar chart */}
        <div className="card col-full">
          <div className="chart-title">Mentions vs Sentiment</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
              <XAxis dataKey="topic" tick={{ fill:'#7899bb', fontSize:9, fontFamily:'Space Mono' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="l" tick={{ fill:'#7899bb', fontSize:9 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="r" orientation="right" tick={{ fill:'#7899bb', fontSize:9 }} axisLine={false} tickLine={false} domain={[0,100]} />
              <Tooltip content={<Tip />} />
              <Bar yAxisId="l" dataKey="mentions"  name="Mentions"   fill="#00f5ff" opacity={.7} radius={[4,4,0,0]} />
              <Bar yAxisId="r" dataKey="sentiment" name="Sentiment %" fill="#ff006e" opacity={.7} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tag cloud */}
      <div className="card">
        <div className="chart-title"><IcTag style={{ width:13, height:13 }} /> Trending Tags</div>
        <div style={{ display:'flex', flexWrap:'wrap' }}>
          {trends.slice(0,5).map((t,i) => (
            <span key={t.topic||i} className="tag" style={{ fontSize:11+i*0.5, opacity:1-i*0.08 }}>{t.topic}</span>
          ))}
          {['#viral','#trending','#tech','#ai','#data','#analytics','#innovation','#future'].map(tag => (
            <span key={tag} className="tag" style={{ opacity:.5 }}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
