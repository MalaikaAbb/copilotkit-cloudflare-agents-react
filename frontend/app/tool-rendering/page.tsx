"use client";

import { CopilotChat, CopilotKit } from "@copilotkit/react-core/v2";
import { ToolRenderers } from "../tool-renderers"; // CHANGED: the doc's app/page.tsx sits next to app/tool-renderers.tsx; this page is the route app/tool-rendering/

export default function Page() {
  return (
    // Use the agent name you registered on CopilotRuntime
    <CopilotKit runtimeUrl="/api/copilotkit" agent="tool-rendering">{/* CHANGED: "default" is not registered; the agent name registered on CopilotRuntime, as the comment above says */}
      <ToolRenderers />
      <CopilotChat agentId="tool-rendering" />{/* CHANGED: same agent name */}
    </CopilotKit>
  );
}
