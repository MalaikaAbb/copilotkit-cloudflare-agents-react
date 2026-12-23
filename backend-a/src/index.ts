// HARNESS: the quickstart's Worker entry (src/index.ts), serving this group's page agents.
// Each page agent lives in its own file under src/ and is re-exported here, so wrangler finds
// its Durable Object class; routeAgentRequest serves it at /agents/<class in kebab case>.
import { routeAgentRequest } from "agents";
import { toThreadRequest } from "@ag-ui/cloudflare-agents";

export default {
  async fetch(request, env): Promise<Response> {
    return (
      (await routeAgentRequest(await toThreadRequest(request), env)) ??
      new Response("Not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
