# Cloudflare Agents + react harness

<!-- GENERATED from registry.json by 2-shared/qa-kit/registry.py. Do not edit: change the registry entry. -->

Docs QA harness for CopilotKit + Cloudflare Agents (react): https://docs.copilotkit.ai/cloudflare-agents. One route per doc page, doc code verbatim, one clip per working page. The goal is to find doc defects; fixes that hide one are banned.

## Rules

`.qa/` is the vendored copy of the shared tooling and rules (written by the sync script; never edit it here). Only the core is always loaded; open the pack for the job at hand.

@.qa/rules/CORE.md

- Building or changing a page, probing, findings: [.qa/rules/packs/build.md](.qa/rules/packs/build.md)
- Recorder actions and clips: [.qa/rules/packs/clip.md](.qa/rules/packs/clip.md)
- Doc drift and versions: [.qa/rules/packs/drift.md](.qa/rules/packs/drift.md)

Every clip is watched by a person before it is uploaded. Never review, score or summarise a recorded clip, and never build anything that does.

## This harness

- Ports (never 3000 / 8000):
  - **3410**: frontend (Next.js; Copilot Runtime at /api/copilotkit*)
  - **8660**: quickstart Worker (backend/, the doc's `npx wrangler dev`; doc 8000, --port)
  - **8661**: page agents Worker A (backend-a/): chat, look and feel, threads, frontend tools
  - **8662**: page agents Worker B (backend-b/): generative UI
  - **8663**: page agents Worker C (backend-c/): shared state, HITL, WebMCP, sub-agents
- Keys: `OPENAI_API_KEY`, `CPK_INTELLIGENCE_API_KEY`. Names in `.env.example`; values in gitignored env files locally and GitHub secrets in CI. Never print or commit them.
- The doc's Worker port 8000 is overridden with `wrangler dev --port`; the frontend reaches it through the doc's own AGENT_URL.
- No Cloudflare account: `wrangler dev` runs workerd locally with a local Durable Object store.
- Each guide page's agent is a Durable Object class in one of the page Workers, served at `/agents/<class in kebab case>`; names registered in `frontend/harness/agents-{a,b,c}.ts`.
- Env files: `backend*/.dev.vars` (OPENAI_API_KEY, read by wrangler dev), `frontend/.env.local` (AGENT_URL, OPENAI_API_KEY, CPK_INTELLIGENCE_API_KEY).
- Page statuses are taken from the team QA doc (new_testing_docs.docx), not probed.
- Start everything: `bash start-all.sh`. Recorder: `autorecorder/` (`npm run record -- --pages=<id>`, `doctor`); `autorecorder/core/` is generated, never edited here.
- `assignment.json` is the single record per page: status, findings, and for a working page its clip.

## Working from this repo alone

The rules mention files of the pipeline workspace (`registry.json`, `2-shared/qa-kit/sync.sh`, `registry.py`, `3-output/`). Without that workspace:
- Shared tools are in `.qa/`: `python .qa/pages/deliver.py`, `node .qa/tools/drift.mjs`, `npx tsx ../.qa/tools/probe.mts` (from `autorecorder/`).
- Put downloaded CI runs and approved clips in `out/<YYYY-MM-DD>/runs/` and `out/<YYYY-MM-DD>/deliver/` (gitignored), in place of `3-output/<date>/`.
- Ports, CI settings, the rules and `autorecorder/core/` are set in the pipeline workspace: never edit them here; ask the owner.
