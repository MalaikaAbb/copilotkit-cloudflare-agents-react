// Doc: human-in-the-loop/useInterrupt src/agent/agents.ts, the Interrupt agent, verbatim below the imports.
// Serves gen-ui-interrupt and interrupt-headless (as the showcase does).
// ADDED: the imports (the page shows the class without them).
import type { ToolSet } from "ai";
import { ShowcaseAgentBase } from "./showcase-agent-base";
import type { Run } from "./showcase-agent-base";
import { INTERRUPT_SYSTEM_PROMPT } from "./prompts";
import { meetingChoice, scheduleMeetingTool } from "./scheduling";

/**
 * gen-ui-interrupt and interrupt-headless: `schedule_meeting` pauses for the
 * user's pick (AI SDK `toolApproval`, an AG-UI interrupt). Its approval
 * carries the picked slot (`approvalValues`): the pages approve with it, or
 * deny the call from Cancel, and the tool reads it from the run (see
 * ./scheduling.ts).
 */
export class Interrupt extends ShowcaseAgentBase {
  protected readonly prompt = INTERRUPT_SYSTEM_PROMPT;
  protected readonly approvalRequired = ["schedule_meeting"];
  approvalValues = { schedule_meeting: meetingChoice };

  protected tools(run: Run): ToolSet {
    return { schedule_meeting: scheduleMeetingTool(run) };
  }
}
