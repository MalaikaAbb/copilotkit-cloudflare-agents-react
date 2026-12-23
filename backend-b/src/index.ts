// HARNESS: the quickstart's Worker entry (src/index.ts), serving this group's page agents.
// Each page agent lives in its own file under src/ and is re-exported here, so wrangler finds
// its Durable Object class; routeAgentRequest serves it at /agents/<class in kebab case>.
import { routeAgentRequest } from "agents";
import { toThreadRequest } from "@ag-ui/cloudflare-agents";

// ADDED: group B page agents (one Durable Object class each).
export { GenUiToolBased } from "./tool-based"; // generative-ui/tool-based -> /agents/gen-ui-tool-based
export { McpApps } from "./mcp-apps"; // generative-ui/mcp-apps -> /agents/mcp-apps
export { OpenGenUi, OpenGenUiAdvanced } from "./open-gen-ui"; // generative-ui/open-generative-ui
// The showcase agents the generative UI pages quote (src/agent/tools.ts, src/agent/a2ui.ts, agents.ts):
export {
  Showcase, // generative-ui/tool-rendering (get_weather, search_flights, roll_dice) -> /agents/showcase
  A2uiFixedSchema, // generative-ui/a2ui/fixed-schema -> /agents/a2ui-fixed-schema
  DeclarativeGenUi, // generative-ui/a2ui/dynamic-schema -> /agents/declarative-gen-ui
  ByocHashbrown, // generative-ui/hashbrown -> /agents/byoc-hashbrown
  ByocJsonRender, // generative-ui/json-render -> /agents/byoc-json-render
} from "./showcase/agents";

export default {
  async fetch(request, env): Promise<Response> {
    return (
      (await routeAgentRequest(await toThreadRequest(request), env)) ??
      new Response("Not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
