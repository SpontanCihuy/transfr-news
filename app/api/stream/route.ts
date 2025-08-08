export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

let listeners = new Set<ReadableStreamDefaultController<Uint8Array>>()

export async function GET() {
  const stream = new ReadableStream<Uint8Array>({ start(controller){ listeners.add(controller) } })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    }
  })
}

export function push(item:any){
  const data = `data: ${JSON.stringify(item)}\n\n`
  const enc = new TextEncoder().encode(data)
  for (const c of listeners) { try { c.enqueue(enc) } catch {} }
}
