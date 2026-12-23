// ADDED: the HITL Overview page gives no agent for useHumanInTheLoop ("knowing the tool exists
// and when to call it" is the agent's only job); run.streamTextOptions() hands the page's
// book_call frontend tool to the model. The showcase serves the page from its shared agent's
// prompt (SYSTEM_PROMPT). Served at /agents/hitl-in-chat.
import { ShowcaseAgentBase } from "./showcase-agent-base";
import { SYSTEM_PROMPT } from "./prompts";

export class HitlInChat extends ShowcaseAgentBase {
  protected readonly prompt = SYSTEM_PROMPT;
}
