#!/usr/bin/env bash
# CI only: writes this repo's env files from the job's secrets (never logged). Called by the
# generated .github/workflows/daily.yml; this file is the repo-specific part of that workflow.
set -eu
[ -n "${OPENAI_API_KEY:-}" ] || echo "::warning::secret OPENAI_API_KEY is not set; the doc agents will fail"
# wrangler dev reads local secrets from .dev.vars (the quickstart's own step), one per Worker.
for d in backend backend-a backend-b backend-c; do printf 'OPENAI_API_KEY=%s\n' "$OPENAI_API_KEY" > "$d/.dev.vars"; done
printf 'AGENT_URL=http://localhost:8660/agents/assistant\n' > frontend/.env.local
printf 'OPENAI_API_KEY=%s\n' "$OPENAI_API_KEY" >> frontend/.env.local
# Threads pages (Intelligence): optional; without it those pages show the doc's no-key behaviour.
if [ -n "${CPK_INTELLIGENCE_API_KEY:-}" ]; then printf 'CPK_INTELLIGENCE_API_KEY=%s\n' "$CPK_INTELLIGENCE_API_KEY" >> frontend/.env.local; fi
# HARNESS: Voice page transcription key (doc: OPENAI_TRANSCRIPTION_API_KEY), same OpenAI key.
printf 'OPENAI_TRANSCRIPTION_API_KEY=%s\n' "$OPENAI_API_KEY" >> frontend/.env.local
# The doc's own override for MCP Apps: the route's default lacks /mcp; the page's later snippet uses https://mcp.excalidraw.com/mcp.
printf 'MCP_SERVER_URL=https://mcp.excalidraw.com/mcp\n' >> frontend/.env.local
