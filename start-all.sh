#!/usr/bin/env bash
# HARNESS: starts CloudflareAgents-React on its harness ports (QA-RULES §4: never 3000/8000).
#   8660 quickstart Worker (backend/; doc command `npx wrangler dev --port 8000`)
#   8661-8663 page agents Workers (backend-a/, backend-b/, backend-c/: one Durable Object per page agent)
#   3410 Next.js frontend; Copilot Runtime at /api/copilotkit (AGENT_URL in frontend/.env.local, the doc's own override)
# wrangler dev reads OPENAI_API_KEY from each Worker's .dev.vars (the doc's way; written by ci/write-env.sh in CI).
cd "$(dirname "$0")"
mkdir -p logs
(cd backend && npx wrangler dev --port 8660 --ip 0.0.0.0 > ../logs/backend-8660.log 2>&1) &
# ── PAGE AGENTS: one Worker per group
(cd backend-a && npx wrangler dev --port 8661 --ip 0.0.0.0 --inspector-port 9661 > ../logs/backend-8661.log 2>&1) &  # chat, look and feel, threads, frontend tools
(cd backend-b && npx wrangler dev --port 8662 --ip 0.0.0.0 --inspector-port 9662 > ../logs/backend-8662.log 2>&1) &  # generative UI
(cd backend-c && npx wrangler dev --port 8663 --ip 0.0.0.0 --inspector-port 9663 > ../logs/backend-8663.log 2>&1) &  # shared state, HITL, webmcp, sub-agents
# ── END PAGE AGENTS
(cd frontend && npm run dev > ../logs/frontend-3410.log 2>&1) &
wait
