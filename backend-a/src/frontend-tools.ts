// Doc: https://docs.copilotkit.ai/cloudflare-agents/frontend-tools, step "Tell the model when to call it":
// the onAGUIRun below is verbatim; the page says it goes "in the quickstart's agent" (class Assistant).
// CHANGED: class name Assistant -> FrontendTools (its own Durable Object, /agents/frontend-tools).
import { Agent } from "agents";
import {
  withAGUI,
  type AGUIRun,
} from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

type State = Record<string, unknown>;

export class FrontendTools extends withAGUI(Agent<Env, State>) {
  onAGUIRun(run: AGUIRun<State>) {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    return streamText({
      model: openai("gpt-6-luna"),
      ...run.streamTextOptions({
        instructions:
          "When the user asks for a new look, call the frontend " +
          "`change_background` tool with a CSS background value.",
      }),
    });
  }
}
