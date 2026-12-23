// Open Generative UI (generative-ui/open-generative-ui): the page gives no agent.
// ADDED: the page gives no agent; the quickstart's Assistant (src/index.ts), one class per agent name the page uses.
import { Agent } from "agents";
import { withAGUI, type AGUIRun } from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

type State = Record<string, unknown>;

export class OpenGenUi extends withAGUI(Agent<Env, State>) {
  onAGUIRun(run: AGUIRun<State>) {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    return streamText({
      model: openai("gpt-6-luna"),
      ...run.streamTextOptions({
        instructions: "You are a helpful assistant embedded in a CopilotKit app.",
      }),
    });
  }
}

export class OpenGenUiAdvanced extends withAGUI(Agent<Env, State>) {
  onAGUIRun(run: AGUIRun<State>) {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    return streamText({
      model: openai("gpt-6-luna"),
      ...run.streamTextOptions({
        instructions: "You are a helpful assistant embedded in a CopilotKit app.",
      }),
    });
  }
}
