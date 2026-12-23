// HARNESS: the quickstart's Worker entry (src/index.ts), serving this group's page agents.
// Each page agent lives in its own file under src/ and is re-exported here, so wrangler finds
// its Durable Object class; routeAgentRequest serves it at /agents/<class in kebab case>.
import { routeAgentRequest } from "agents";
import { toThreadRequest } from "@ag-ui/cloudflare-agents";

export { AgenticChat } from "./agentic-chat";
export { PrebuiltSidebar } from "./prebuilt-sidebar";
export { PrebuiltPopup } from "./prebuilt-popup";
export { ChatCustomizationCss } from "./chat-customization-css";
export { ChatSlots } from "./chat-slots";
export { HeadlessSimple } from "./headless-simple";
export { HeadlessComplete } from "./headless-complete";
export { MyAgent } from "./my-agent";
export { Voice } from "./voice";
export { Threads } from "./threads";
export { ReasoningDefault } from "./reasoning-default";
export { ReasoningCustom } from "./reasoning-custom";
export { FrontendTools } from "./frontend-tools";

export default {
  async fetch(request, env): Promise<Response> {
    return (
      (await routeAgentRequest(await toThreadRequest(request), env)) ??
      new Response("Not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
