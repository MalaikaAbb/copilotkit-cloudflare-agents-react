// ADDED: the page gives no agent; the quickstart's Assistant (backend/src/index.ts), as its own
// Durable Object so the page has its own agent at /agents/<kebab>. Pages: custom-look-and-feel/headless-ui (Complete).
// CHANGED: class name Assistant -> HeadlessComplete (one Durable Object class per page agent).
import { Agent } from "agents";
import {
  withAGUI,
  type AGUIRun,
} from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

type State = Record<string, unknown>;

export class HeadlessComplete extends withAGUI(Agent<Env, State>) {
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
