// HARNESS: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Every page agent of group B is a Durable Object class in backend-b/ (port 8662), served at /agents/<class in kebab case>.
import { HttpAgent } from "@ag-ui/client";

const W = "http://localhost:8662"; // HARNESS: group B Worker (never 8000)
const at = (path: string) => new HttpAgent({ url: `${W}/agents/${path}` });

export const harnessAgents: Record<string, HttpAgent> = {
  "gen-ui-tool-based": at("gen-ui-tool-based"), // generative-ui/tool-based (the page's onAGUIRun, backend-b/src/tool-based.ts)
  "tool-rendering": at("showcase"), // generative-ui/tool-rendering, per-tool (the showcase agent the page quotes)
  "tool-rendering-default-catchall": at("showcase"), // same page, default catch-all
  "tool-rendering-custom-catchall": at("showcase"), // same page, custom catch-all
};
// Not here: the components pages use the root layout's "assistant" (quickstart Worker); A2UI, JSON Render,
// Hashbrown, MCP Apps and Open Generative UI register their agents in their own runtime routes (app/api/copilotkit-*).
