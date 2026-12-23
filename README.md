# CloudflareAgents-React: CopilotKit docs QA (Cloudflare Agents SDK, React)

QA harness for https://docs.copilotkit.ai/cloudflare-agents. Every reachable doc page has a route in a real Next.js app with the doc's snippets pasted **verbatim**; every page that works as documented gets a clip of a reader following it. Defects are listed in [FINDINGS.md](FINDINGS.md). The only allowed edits are marked `CHANGED:`, `ADDED:` or `HARNESS`. Page statuses come from the team's QA document, not from probes.

## Layout

```
backend/        the quickstart's Worker (Cloudflare Agents SDK over AG-UI, wrangler dev): 8660
backend-a/      page agents Worker A (8661): chat, look and feel, threads, frontend tools
backend-b/      page agents Worker B (8662): generative UI
backend-c/      page agents Worker C (8663): shared state, HITL, WebMCP, sub-agents
frontend/       Next.js app (3410), one route per doc page; Copilot Runtime at /api/copilotkit*
autorecorder/   clip recorder (config/pages*.ts, actions/); films only ✅ pages
doc-snapshot/   docs snapshot used by the drift check
assignment.json per-page status, findings and clip links
start-all.sh    starts every server on the harness ports (never 3000 / 8000)
```

Each guide page's agent is a Durable Object class in one of the page Workers, served by `routeAgentRequest` at `/agents/<class in kebab case>`; the names the pages use are registered in `frontend/harness/agents-{a,b,c}.ts`. No Cloudflare account is needed: `wrangler dev` runs workerd locally.

## Run

1. `OPENAI_API_KEY=...` in `backend/.dev.vars` and each `backend-*/.dev.vars`; `frontend/.env.local` as in `.env.example`.
2. `npm install` in `frontend/`, `backend/` and each `backend-*/` (Node 22.12+), then `bash start-all.sh`.
3. Open http://localhost:3410 (quickstart) or http://localhost:3410/<route>.
