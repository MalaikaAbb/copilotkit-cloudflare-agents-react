// MCP Apps page: the runtime block below is the page's src/app/api/copilotkit-mcp-apps/route.ts, verbatim.
// ADDED: imports, the `agents` record the block uses (never defined on the page) and the POST handler,
// from the showcase's route (showcase/integrations/cloudflare-agents/src/app/api/copilotkit-mcp-apps/route.ts).
//
// headless-complete (Headless UI page, group A) shares this runtime, as in the showcase.

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  CopilotRuntime,
  createCopilotRuntimeHandler,
} from "@copilotkit/runtime/v2";
import { HttpAgent } from "@ag-ui/client";

// ADDED: the page gives no agent; mcp-apps is the quickstart's Assistant as backend-b's McpApps (port 8662),
// headless-complete is group A's HeadlessComplete (port 8661). Never 8000.
const mcpAppsAgent = new HttpAgent({ url: "http://localhost:8662/agents/mcp-apps" });
const agents = {
  "headless-complete": new HttpAgent({ url: "http://localhost:8661/agents/headless-complete" }),
  "mcp-apps": mcpAppsAgent,
};

// @region[runtime-mcpapps-config]
// The `mcpApps.servers` config is all you need server-side. The runtime
// auto-applies the MCP Apps middleware to every registered agent: on each
// MCP tool call it fetches the associated UI resource and emits an
// `activity` event that the built-in `MCPAppsActivityRenderer` renders
// inline in the chat.
const runtime = new CopilotRuntime({
  // @ts-ignore -- see main route.ts; published CopilotRuntime's `agents`
  // type wraps Record in MaybePromise<NonEmptyRecord<...>> which rejects
  // plain Records. Fixed in source, pending release.
  agents,
  mcpApps: {
    servers: [
      {
        type: "http",
        url: process.env.MCP_SERVER_URL || "https://mcp.excalidraw.com",
        // Always pin a stable `serverId`. Without it CopilotKit hashes the
        // URL, and a URL change silently breaks restoration of persisted
        // MCP Apps in prior conversation threads.
        serverId: "excalidraw",
      },
    ],
  },
});
// @endregion[runtime-mcpapps-config]

export const POST = async (req: NextRequest) => {
  try {
    const copilotHandler = createCopilotRuntimeHandler({
      runtime,
      basePath: "/api/copilotkit-mcp-apps",
      mode: "single-route",
    });
    return await copilotHandler(req);
  } catch (error: unknown) {
    const e = error as { message?: string; stack?: string };
    return NextResponse.json(
      { error: e.message, stack: e.stack },
      { status: 500 },
    );
  }
};
