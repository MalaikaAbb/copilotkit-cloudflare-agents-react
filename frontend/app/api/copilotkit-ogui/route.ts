// Open Generative UI page: the runtime block inside createCopilotRuntimeHandler is the page's
// src/app/api/copilotkit-ogui/route.ts, verbatim.
// ADDED: imports, the `agents` record the block uses (never defined on the page) and the POST handler,
// from the showcase's route (showcase/integrations/cloudflare-agents/src/app/api/copilotkit-ogui/route.ts).

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  CopilotRuntime,
  createCopilotRuntimeHandler,
} from "@copilotkit/runtime/v2";
import { HttpAgent } from "@ag-ui/client";

// ADDED: the page gives no agent; the quickstart's Assistant as backend-b's OpenGenUi / OpenGenUiAdvanced (port 8662, never 8000).
const agents = {
  "open-gen-ui": new HttpAgent({ url: "http://localhost:8662/agents/open-gen-ui" }),
  "open-gen-ui-advanced": new HttpAgent({ url: "http://localhost:8662/agents/open-gen-ui-advanced" }),
};

export const POST = async (req: NextRequest) => {
  try {
    const copilotHandler = createCopilotRuntimeHandler({
      runtime: new CopilotRuntime({
        // @ts-ignore -- see main route.ts
        agents,
        openGenerativeUI: {
          agents: ["open-gen-ui", "open-gen-ui-advanced"],
        },
      }),
      basePath: "/api/copilotkit-ogui",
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
