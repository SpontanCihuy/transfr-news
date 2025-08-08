export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'
import { push } from '../../stream/route'

export async function POST(req: NextRequest){
  const body = await req.json()
  const items:any[] = []
  if (body.xml){ items.push({ kind:'rss', raw: body.xml, source: body.source }) }
  if (body.x){ for (const t of body.x.data||[]) items.push({ kind:'x', raw: t, source: body.source }) }

  for (const chunk of items){
    const payload = await normalizeWithLLM(chunk)
    push(payload)
  }
  return Response.json({ ok: true })
}

async function normalizeWithLLM(chunk:any){
  const prompt = `You are a football transfer parser. Return JSON with { id, title, link, pubDate, source, author, image, league, status, summary, ai:{player,fromClub,toClub,fee,currency,contractYears,position,nationality,confidence,short} } Make id stable (use link or tweet id).`
  const messages = [{ role:'system', content: prompt }, { role:'user', content: JSON.stringify(chunk).slice(0,12000) }]

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method:'POST',
    headers: { 'content-type':'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages, temperature: 0.2 })
  })
  const json = await res.json()
  const text = json?.choices?.[0]?.message?.content || '{}'
  try{ return JSON.parse(text) }catch{
    return { id: crypto.randomUUID(), title:'Unparsed', link:'#', pubDate:new Date().toISOString(), source: chunk.source, league:'Others', status:'Update', ai:{ confidence:0.1, short:'LLM parse failed' } }
  }
}
