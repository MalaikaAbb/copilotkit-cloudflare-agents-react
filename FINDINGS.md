# Findings: CopilotKit docs, Cloudflare Agents + React

Open doc defects for https://docs.copilotkit.ai/cloudflare-agents (React pages). Page statuses and the dev blockers below come from the team's QA document (`new_testing_docs.docx`, Cloudflare Agents › React Guides); minor notes are what building each page verbatim in this harness needed.

Stack: `@copilotkit/react-core` 1.93.2, `@copilotkit/runtime` 1.93.2, `@ag-ui/client` 1.0.9 (the doc pins 1.0.5), Next.js 16.4.5, React 19.3.0 · `agents` 0.38.1, `@ag-ui/cloudflare-agents` 0.2.2, `ai` 7.1.18, `@ai-sdk/openai` 4.0.143, `wrangler` 4.177.0 (workerd, local Durable Objects) · Node 24.16.0, npm · Linux (Ubuntu, kernel 6.17) · docs snapshot 2026-12-23. CI installs npm `latest` CopilotKit / AG-UI each run (`VERSIONS.md`).

## Dev blockers

### [State Rendering](https://docs.copilotkit.ai/cloudflare-agents/generative-ui/state-rendering)

**#1** The page's frontend and backend examples don't match each other, so the state card the page describes is not rendered when you follow it (team QA doc: "Inconsistent examples for frontend and backend"; recording: https://www.loom.com/share/fe54e855febc4549b8a632bff3041797).

### [Components and surfaces](https://docs.copilotkit.ai/cloudflare-agents/generative-ui/components)

**#2** The example agent on the Cloudflare Agents page is the Built-in Agent, not a Cloudflare agent (wrong-framework code, QA-RULES §3) (team QA doc: "Built in agent given in example"; recording: https://www.loom.com/share/9dcc9ea6aeb64c648718d05ed429e8ff).

### [Dynamic Schema A2UI](https://docs.copilotkit.ai/cloudflare-agents/generative-ui/a2ui/dynamic-schema)

**#25** The dashboard never renders: the agent says it is ready, and the chat shows a render error in its place.
- **Error (6/6 tries, CI probes 2026-12-28 and 2026-12-29):** `A2UI render error: Cannot read properties of undefined (reading 'map')` / `Unable to display this surface: Cannot read properties of undefined (reading 'map')`.
- **Doc:** "The A2UI middleware intercepts the stream and renders cards progressively as data items arrive."

### [Shared State](https://docs.copilotkit.ai/cloudflare-agents/shared-state)

**#5** Every agent run fails.
- **Error:** `{"error":"state is not defined"}` (team QA doc; recording: https://www.loom.com/share/e9d6a5e8c955498782ec102ca4b6e53d).
- **Confirmed by harness:** built verbatim (quickstart agent plus both `src/agent/tools.ts` snippets, `backend-c/src/shared-state.ts`), the `set_notes` tool returns exactly that: `update(state, { notes })` uses a `state` accessor the page never defines.

### [State Streaming](https://docs.copilotkit.ai/cloudflare-agents/shared-state/streaming)

**#6** Every agent run fails.
- **Error:** `{"error":"state is not defined"}` (team QA doc; recording: https://www.loom.com/share/2681b38038b6461a92489cc86de14dd3).
- **Confirmed by harness:** built verbatim (`backend-c/src/state-streaming.ts`), the run ends with `RUN_ERROR "state is not defined"`, thrown at `state.get().document` in `onInputDelta`: `state` is never defined on the page.

### [Governed Action Approval UI](https://docs.copilotkit.ai/cloudflare-agents/human-in-the-loop/governed-actions)

**#7** The approval flow does not work as documented (team QA doc: "Issue", shown in its recording: https://www.loom.com/share/e6802c975cfe43a1a6a22f792c2750af). The page's only agent example is not a Cloudflare agent.

## Minor notes

- **#8** Headless UI: `generateMessageId` is used but never defined or imported; `UserBubble`, `AssistantBubble`, `visible` and the composer's input / send buttons are never defined (team QA doc says the same; harness helpers marked `ADDED:`).
- **#9** Voice: the runtime route imports `cloudflareAgent`, `withForwardedHeaders` and `probeHeaderFetch` from `@/lib/cloudflare-agents`, a file no page shows (harness file marked `ADDED:`).
- **#10** Reasoning / Reasoning Messages: no agent is given; the hint `reasoning: { effort: "high", summary: "auto" }` is the OpenAI API's shape, while the AI SDK takes `providerOptions.openai` (`reasoningEffort`, `reasoningSummary`); without it no reasoning card appears.
- **#11** Frontend Tools: the agent code is only an `onAGUIRun` fragment, to be put "in the quickstart's agent".
- **#12** Prebuilt components, CSS, Slots, Multimodal, Threads: no agent is shown for the page's agent name; the harness serves each with a copy of the quickstart's `Assistant` (`ADDED:`).
- **#13** Next.js logs `require('node:crypto').randomUUID()` "unstable value in a Client Component" from `CopilotKitProvider` on every route (dev "N Issues" badge hidden, QA-RULES §1).
- **#14** Render agent state in your app: the provider names no agent, so `useAgent()` looks for `default` while the quickstart registers `assistant` (one-string fix, `agent="assistant"`).
- **#15** Agent Read-Only Context and HITL Overview: the page shows only the run loop (or no agent); the agent class and its system prompt are never shown (harness agent marked `ADDED:`).
- **#16** Pausing the Agent for Input / Headless Interrupts: the base class around the doc's `onAGUIRun` and its imports are never shown.
- **#17** WebMCP: `searchOrders` is never defined.
- **#18** Sub-agents: the page never shows where the sub-agent tools' `state` comes from (the same gap as #5); the harness supplies it (`ADDED:`).
- **#19** The agent snippets import `zod`, which no install step lists (it comes in through `ai`).
- **#20** Components as Tools: only the `useComponent` call is shown; `BarChart` / `PieChart` and their schemas are never defined (team QA doc notes the same for `BarChart`; harness copies from the showcase).
- **#21** Tool Call Rendering: the provider targets `default`, which the runtime never registers (one-string rename to the registered name); the `suggestions` helper it imports is never shown.
- **#22** Dynamic / Fixed Schema A2UI, JSON Render, Hashbrown: the agent code is excerpts of a larger agent (`src/agent/tools.ts`, `a2ui.ts`, `agents.ts`) that the pages never give whole; Fixed Schema's renderers use primitives the page never shows.
- **#23** MCP Apps and Open Generative UI: the runtime blocks use an `agents` record and agents the pages never define; Open Generative UI's advanced block ends mid-JSX and uses a `Chat` it never shows; MCP Apps' route defaults to `https://mcp.excalidraw.com` while the page's later snippet uses `…/mcp` (the doc's `MCP_SERVER_URL` override is set).
- **#24** Components and surfaces sub-pages: the provider names no agent (the runtime has no `default`); `Product` / `ProductRow` (Surfaces), `Airport` / `Arrow` (Adopt from A2UI) and the `Cart` type (State and actions) are never defined; `shopUI` is split across several blocks.
- **#26** State and actions: some runs end with no product card and no reply (4 of 10 probe tries, 2026-12-28 and 2026-12-29); the other runs render both cards. Intermittent, cause not confirmed.
