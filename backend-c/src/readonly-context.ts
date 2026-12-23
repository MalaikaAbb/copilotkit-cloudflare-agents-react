// ADDED: the Agent Read-Only Context page shows only the run loop (agents.ts onAGUIRun, in
// ./showcase-agent-base.ts); run.streamTextOptions() adds the useAgentContext entries to the
// instructions. The showcase serves the page from its shared agent's prompt (SYSTEM_PROMPT).
// Served at /agents/readonly-state-agent-context.
import { ShowcaseAgentBase } from "./showcase-agent-base";
import { SYSTEM_PROMPT } from "./prompts";

export class ReadonlyStateAgentContext extends ShowcaseAgentBase {
  protected readonly prompt = SYSTEM_PROMPT;
}
