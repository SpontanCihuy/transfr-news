# Transfer Tracker AI (Next.js + Tailwind + SSE)

Live football transfer feed aggregated from RSS and X (Twitter), normalized by an LLM, and pushed to clients instantly via Server-Sent Events.

## Deploy the easy way (GitHub -> Vercel)

1. **Create a repo** and push this folder.
2. Go to Vercel -> New Project -> import your repo.
3. Set Environment Variables (Project -> Settings -> Environment Variables):
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (e.g., `gpt-4o-mini`)
   - `X_BEARER` (X API v2 Bearer token)
4. Deploy. The included `vercel.json` schedules `/api/ingest` every 5 minutes.
5. Open the site, click **Sync now**, add sources, and watch items stream in live.

## Local dev

```bash
npm i
npm run dev
```

Open http://localhost:3000

