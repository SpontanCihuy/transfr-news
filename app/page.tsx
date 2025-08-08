'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TransferItem } from './lib/types'

type SourceDef = { kind: 'rss' | 'x'; name: string; url?: string; query?: string }

const DEFAULT_SOURCES: SourceDef[] = [
  { kind: 'rss', name: 'BBC Football', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml' },
  { kind: 'rss', name: 'Sky Sports Transfers', url: 'https://www.skysports.com/feeds/12040/news' },
  { kind: 'rss', name: 'The Guardian – Football', url: 'https://www.theguardian.com/football/rss' },
  { kind: 'x', name: 'X: #transfers', query: '#transfers (football OR soccer) -is:retweet lang:en' },
]

const gradient = 'bg-[radial-gradient(1200px_600px_at_50%_-10%,rgba(59,130,246,0.20),transparent),radial-gradient(800px_400px_at_10%_120%,rgba(16,185,129,0.20),transparent),radial-gradient(800px_400px_at_90%_120%,rgba(236,72,153,0.20),transparent)]'

export default function Page() {
  const [sources, setSources] = useLocalStorage<SourceDef[]>('sources', DEFAULT_SOURCES)
  const [items, setItems] = useState<TransferItem[]>([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [league, setLeague] = useState('All')
  const [status, setStatus] = useState('All')
  const [live, setLive] = useLocalStorage('live', true)
  const [aiOn, setAiOn] = useLocalStorage('ai', true)
  const [refreshInterval, setRefreshInterval] = useLocalStorage('refresh', 5)
  const evtRef = useRef<EventSource | null>(null)

  // Live SSE
  useEffect(() => {
    if (!live) return
    const es = new EventSource('/api/stream')
    evtRef.current = es
    es.onmessage = (e) => {
      try {
        const item: TransferItem = JSON.parse(e.data)
        setItems((prev) => upsert(prev, item))
      } catch {}
    }
    es.onerror = () => {}
    return () => es.close()
  }, [live])

  // Manual/interval sync
  async function sync() {
    setLoading(true)
    try {
      await fetch('/api/ingest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sources, ai: aiOn }) })
    } finally { setLoading(false) }
  }
  useEffect(() => {
    sync()
    const id = setInterval(sync, Math.max(2, Number(refreshInterval)) * 60 * 1000)
    return () => clearInterval(id)
  }, [sources, aiOn, refreshInterval])

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    return items.filter((it) => {
      const mq = !q || (it.title + ' ' + (it.summary||'') + ' ' + (it.ai?.player||'') + ' ' + (it.ai?.fromClub||'') + ' ' + (it.ai?.toClub||'')).toLowerCase().includes(q)
      const ml = league === 'All' || it.league === league
      const ms = status === 'All' || it.status === status
      return mq && ml && ms
    }).sort((a,b) => +new Date(b.pubDate) - +new Date(a.pubDate))
  }, [items, query, league, status])

  return (
    <div className={`min-h-screen ${gradient}`}>
      <header className="sticky top-0 z-30 backdrop-blur bg-white/60 border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">⚽ Transfer Tracker <span className="text-blue-600">AI</span></h1>
            <p className="text-sm text-slate-600">Live rumours & confirmed deals — RSS + X — with AI normalization</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="badge">{aiOn ? 'AI On' : 'AI Off'}</span>
            <span className="badge">{live ? 'Live On' : 'Live Off'}</span>
            <button className="btn" onClick={sync}>{loading ? 'Syncing…' : 'Sync now'}</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 space-y-3 order-2 lg:order-1">
            <div className="card">
              <div className="flex flex-wrap items-center gap-2">
                <input className="input max-w-md" placeholder="Search players, clubs, leagues…" value={query} onChange={(e)=>setQuery(e.target.value)} />
                <select className="select" value={league} onChange={(e)=>setLeague(e.target.value)}>
                  {['All','Premier League','La Liga','Serie A','Bundesliga','Ligue 1','MLS','Others'].map(l=><option key={l}>{l}</option>)}
                </select>
                <select className="select" value={status} onChange={(e)=>setStatus(e.target.value)}>
                  {['All','Confirmed','Rumour','Update'].map(s=><option key={s}>{s}</option>)}
                </select>
                <span className="ml-auto badge">{filtered.length} updates</span>
              </div>
            </div>

            {filtered.map((it) => (
              <a key={it.id} href={it.link} target="_blank" rel="noreferrer" className="block card hover:shadow-lg">
                <div className="flex items-start gap-3">
                  {it.image ? <img src={it.image} alt="" className="w-24 h-24 object-cover rounded-xl" /> : null}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="badge">{it.status}</span>
                      <span className="badge">{it.source}</span>
                      <span className="badge">{it.league}</span>
                      {it.author && <span className="badge">by {it.author}</span>}
                      {it.ai && <span className="badge">AI {Math.round((it.ai.confidence||0)*100)}%</span>}
                    </div>
                    <div className="font-semibold leading-snug line-clamp-2">{it.title}</div>
                    {it.ai?.short ? <div className="text-sm text-slate-700 mt-1">{it.ai.short}</div> :
                      it.summary ? <div className="text-sm text-slate-600 line-clamp-2 mt-1" dangerouslySetInnerHTML={{ __html: it.summary }} /> : null}
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500 mt-2">
                      <span>{new Date(it.pubDate).toLocaleString()}</span>
                      {it.ai?.player && <span>• <b>{it.ai.player}</b> {it.ai.position?`(${it.ai.position})`:''}</span>}
                      {it.ai?.fromClub && it.ai?.toClub && <span>• {it.ai.fromClub} → {it.ai.toClub}</span>}
                      {it.ai?.fee && <span>• Fee: {it.ai.fee} {it.ai.currency||'€'}</span>}
                    </div>
                  </div>
                </div>
              </a>
            ))}

            {!loading && filtered.length === 0 && <div className="card text-center text-slate-500">No updates match your filters yet.</div>}
            {loading && <div className="card text-center text-slate-500">Syncing…</div>}
          </div>

          <div className="space-y-3 order-1 lg:order-2">
            <div className="card">
              <div className="font-medium mb-2">Add Source</div>
              <AddSource onAdd={(src)=>setSources((s)=>[...s, src])} />
            </div>
            <div className="card">
              <div className="font-medium mb-2">Sources</div>
              <div className="space-y-2">
                {sources.map((s,i)=>(
                  <div key={s.name+i} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{s.name}</div>
                      <div className="text-xs text-slate-500 truncate">{s.kind==='rss'?s.url:s.query}</div>
                    </div>
                    <span className="badge">{s.kind.toUpperCase()}</span>
                    <button className="btn" onClick={()=>setSources(x=>x.filter((_,idx)=>idx!==i))}>Delete</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="card text-xs text-slate-600">
              <div className="font-medium mb-1">Tips</div>
              <p>Add X query: <code>from:@FabrizioRomano -is:retweet</code></p>
              <p>Set <code>OPENAI_API_KEY</code> and <code>X_BEARER</code> in Vercel.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function AddSource({ onAdd }:{ onAdd:(s:SourceDef)=>void }){
  const [kind, setKind] = useState<'rss'|'x'>('rss')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [query, setQuery] = useState('')
  const valid = name.trim() && (kind==='rss' ? /^https?:\/\//i.test(url.trim()) : query.trim().length>2)
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <select className="select" value={kind} onChange={(e)=>setKind(e.target.value as any)}>
          <option value="rss">RSS</option>
          <option value="x">X</option>
        </select>
        <input className="input" placeholder="Name" value={name} onChange={(e)=>setName(e.target.value)} />
      </div>
      {kind==='rss' ? (
        <input className="input" placeholder="Feed URL (https://…)" value={url} onChange={(e)=>setUrl(e.target.value)} />
      ) : (
        <input className="input" placeholder="X query (e.g., from:@FabrizioRomano -is:retweet)" value={query} onChange={(e)=>setQuery(e.target.value)} />
      )}
      <button className="btn disabled:opacity-50" disabled={!valid} onClick={()=>{
        onAdd({kind, name:name.trim(), url: kind==='rss'?url.trim():undefined, query: kind==='x'?query.trim():undefined})
        setName(''); setUrl(''); setQuery('')
      }}>Add</button>
    </div>
  )
}

function useLocalStorage<T>(key:string, initial:T){
  const [v,setV]=useState<T>(()=>{
    try{ const raw=localStorage.getItem(key); return raw?JSON.parse(raw):initial }catch{return initial}
  })
  useEffect(()=>{ try{localStorage.setItem(key, JSON.stringify(v))}catch{} },[key,v])
  return [v,setV] as const
}

function upsert(list:TransferItem[], item:TransferItem){
  const idx = list.findIndex((x)=>x.id===item.id || x.link===item.link)
  if (idx===-1) return [item, ...list]
  const merged = { ...list[idx], ...item, ai: { ...list[idx].ai, ...item.ai } }
  return [merged, ...list.slice(0,idx), ...list.slice(idx+1)]
}
