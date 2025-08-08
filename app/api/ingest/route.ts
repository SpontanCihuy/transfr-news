export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  const { sources, ai } = await req.json()
  // RSS
  await Promise.all((sources||[]).filter((s:any)=>s.kind==='rss').map(async (s:any)=>{
    try{
      const res = await fetch(s.url, { cache:'no-store' })
      const xml = await res.text()
      await fetch(new URL('/api/ai/normalize', req.url), { method:'POST', body: JSON.stringify({ xml, source: s.name }) })
    }catch{}
  }))
  // X (Twitter) requires bearer
  if (process.env.X_BEARER){
    await Promise.all((sources||[]).filter((s:any)=>s.kind==='x').map(async (s:any)=>{
      try{
        const q = new URLSearchParams({ query: s.query, 'max_results':'10', 'tweet.fields':'created_at,author_id', expansions:'author_id', 'user.fields':'name,username,verified', })
        const res = await fetch(`https://api.twitter.com/2/tweets/search/recent?${q}`, { headers: { Authorization: `Bearer ${process.env.X_BEARER}` } })
        const json = await res.json()
        await fetch(new URL('/api/ai/normalize', req.url), { method:'POST', body: JSON.stringify({ x: json, source: s.name }) })
      }catch{}
    }))
  }
  return Response.json({ ok: true })
}

