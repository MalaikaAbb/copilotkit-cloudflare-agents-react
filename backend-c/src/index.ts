// HARNESS: the quickstart's Worker entry (src/index.ts), serving this group's page agents.
// Each page agent lives in its own file under src/ and is re-exported here, so wrangler finds
// its Durable Object class; routeAgentRequest serves it at /agents/<class in kebab case>.
import { routeAgentRequest } from "agents";
import { toThreadRequest } from "@ag-ui/cloudflare-agents";

// Group C page agents (one Durable Object class each)
export { SharedStateReadWrite } from "./shared-state"; // shared-state
export { SharedStateStreaming } from "./state-streaming"; // shared-state/streaming
export { ReadonlyStateAgentContext } from "./readonly-context"; // shared-state/agent-readonly
export { HitlInChat } from "./hitl-in-chat"; // human-in-the-loop
export { Interrupt } from "./interrupt"; // human-in-the-loop/useInterrupt, human-in-the-loop/headless
export { Subagents } from "./subagents"; // multi-agent/subagents

export default {
  async fetch(request, env): Promise<Response> {
    return (
      (await routeAgentRequest(await toThreadRequest(request), env)) ??
      new Response("Not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
