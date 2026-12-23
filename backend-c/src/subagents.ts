// ADDED: the Sub-Agents page shows the supervisor's tools and prompts, not the agent that holds
// them. The showcase serves the page from its shared agent (SYSTEM_PROMPT, maxSteps 25, tools
// given the state accessor); this class is that agent with only the page's tools.
// Served at /agents/subagents.
import type { ToolSet } from "ai";
import { ShowcaseAgentBase } from "./showcase-agent-base";
import type { Run } from "./showcase-agent-base";
import { SYSTEM_PROMPT } from "./prompts";
import { subagentTools } from "./subagent-tools";

export class Subagents extends ShowcaseAgentBase {
  protected readonly prompt = SYSTEM_PROMPT;
  protected readonly maxSteps = 25;

  protected tools(run: Run): ToolSet {
    return subagentTools({
      state: this.stateAccess(),
      model: () => this.model(run),
      providerOptions: this.providerOptions(),
    });
  }
}
