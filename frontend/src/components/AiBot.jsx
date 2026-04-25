import React, { useState, useRef, useEffect } from 'react'
import { IcBot, IcSend, IcX } from '../icons'

const INIT_MSG = {
  role: 'bot',
  text: "Hello. I am PulseAI — your social media trend intelligence assistant.\n\nI can help you understand trends, explain metrics, interpret analytics data, or navigate the platform.\n\nWhat would you like to know?",
}

const QUICK = [
  'What platforms are trending?',
  'Explain virality score',
  'How is sentiment measured?',
  'How do I generate a report?',
]

const reply = msg => {
  const q = msg.toLowerCase()
  if (q.includes('viral') || q.includes('velocity'))
    return "**Virality Score** (0–100) measures how rapidly a trend spreads across networks.\n\nKey factors:\n— Share velocity across platforms\n— Cross-network mention rate\n— Engagement acceleration\n— Time-to-peak duration\n\nA score above 90 indicates exponential viral growth."
  if (q.includes('sentiment'))
    return "**Sentiment Analysis** classifies post tone using natural language processing:\n\n— Positive (70–100%) — enthusiasm, praise\n— Neutral (40–70%) — factual, informational\n— Negative (0–40%) — criticism, complaints\n\nEach post is scored 0–100 and averaged per trend."
  if (q.includes('platform') || q.includes('trending'))
    return "**Current Platform Rankings by Velocity:**\n\n01 · TikTok — 94 velocity score\n02 · Twitter — 88 velocity\n03 · Instagram — 76 velocity\n04 · YouTube — 65 velocity\n05 · Reddit — 52 velocity\n\nTikTok leads with 31% growth this week."
  if (q.includes('report'))
    return "**Reports** are generated on-demand via the Reports page (FR-7).\n\nEach report includes:\n— Top 5 trending topics by mentions\n— Platform engagement comparison\n— Sentiment breakdown\n— Viral event timeline\n— AI-generated summary\n\nNavigate to Reports in the sidebar to generate one now."
  if (q.includes('search') || q.includes('filter'))
    return "**Search & Filter** (FR-5) is available in the Trend Analyzer.\n\nYou can:\n— Search trends by keyword in real time\n— Filter by platform\n— Sort by mentions, sentiment or velocity\n— Set minimum engagement thresholds"
  if (q.includes('admin'))
    return "**Admin features** (AR-1 to AR-4) include:\n\n— User creation and deactivation\n— System health monitoring\n— Live error and activity logs\n— API data source management\n— Configuration overview\n\nLog in with an admin account to access the Admin panel."
  if (q.includes('hello') || q.includes('hi') || q.includes('hey'))
    return "Hello. How can I assist you with social media trend analysis today?\n\nI can explain metrics, help navigate the platform, or answer questions about specific trends."
  return `Understood — you asked about: \"${msg.slice(0, 60)}\"\n\nBased on current data, all platforms show increased activity around AI and tech topics this week.\n\nFor detailed analysis, visit the Trend Analyzer page and select your platform of interest.`
}

export default function AiBot() {
  const [open, setOpen]     = useState(false)
  const [msgs, setMsgs]     = useState([INIT_MSG])
  const [input, setInput]   = useState('')
  const [typing, setTyping] = useState(false)
  const endRef              = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, typing])

  const send = async text => {
    const msg = (text || input).trim()
    if (!msg) return
    setInput('')
    setMsgs(p => [...p, { role: 'user', text: msg }])
    setTyping(true)
    await new Promise(r => setTimeout(r, 700 + Math.random() * 500))
    setTyping(false)
    setMsgs(p => [...p, { role: 'bot', text: reply(msg) }])
  }

  const fmt = text => text.split('\n').map((line, i, arr) => {
    const html = line.replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--cyan)">$1</strong>')
    return <span key={i} dangerouslySetInnerHTML={{ __html: html + (i < arr.length - 1 ? '<br/>' : '') }} />
  })

  return (
    <>
      <button className="chat-fab" onClick={() => setOpen(o => !o)} title="PulseAI Assistant">
        {open ? <IcX /> : <IcBot />}
      </button>

      {open && (
        <div className="chat-win">
          <div className="chat-hdr">
            <div className="chat-avatar"><IcBot style={{ width:13, height:13, stroke:'#000', strokeWidth:2.5 }} /></div>
            <div>
              <div className="chat-bot-name">PulseAI Assistant</div>
              <div className="chat-bot-status">
                <span className="pulse-dot" style={{ width:5, height:5 }} />
                Online · v2.0
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{ marginLeft:'auto', background:'none', border:'none', color:'var(--muted)', cursor:'pointer', display:'flex', alignItems:'center' }}>
              <IcX style={{ width:14, height:14 }} />
            </button>
          </div>

          <div className="chat-msgs">
            {msgs.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>{fmt(m.text)}</div>
            ))}
            {typing && <div className="chat-msg bot"><div className="typing-dots"><span /><span /><span /></div></div>}
            <div ref={endRef} />
          </div>

          {msgs.length <= 2 && (
            <div className="quick-wrap">
              {QUICK.map(q => <button key={q} className="quick-btn" onClick={() => send(q)}>{q}</button>)}
            </div>
          )}

          <div className="chat-inp-row">
            <input
              className="chat-inp"
              placeholder="Ask PulseAI anything..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
            />
            <button className="chat-send" onClick={() => send()}>
              <IcSend style={{ width:12, height:12, stroke:'#000' }} />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
