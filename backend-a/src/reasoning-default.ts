// ADDED: the page gives no agent; the quickstart's Assistant (backend/src/index.ts), as its own
// Durable Object so the page has its own agent at /agents/<kebab>. Pages: generative-ui/reasoning, custom-look-and-feel/reasoning-messages.
// CHANGED: class name Assistant -> ReasoningDefault (one Durable Object class per page agent).
import { Agent } from "agents";
import {
  withAGUI,
  type AGUIRun,
} from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

type State = Record<string, unknown>;

export class ReasoningDefault extends withAGUI(Agent<Env, State>) {
  onAGUIRun(run: AGUIRun<State>) {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    return streamText({
      model: openai("gpt-6-luna"),
      ...run.streamTextOptions({
        instructions: "You are a helpful assistant embedded in a CopilotKit app.",
      }),
      // ADDED: reasoning-messages says "If no card appears, your agent does not stream reasoning. For
      // OpenAI models, ask for a reasoning summary in the model options, for example
      // `reasoning: { effort: "high", summary: "auto" }`". That is the OpenAI API shape; in the AI SDK
      // the same request is providerOptions.openai (reasoningEffort / reasoningSummary).
      providerOptions: { openai: { reasoningEffort: "high", reasoningSummary: "auto" } },
    });
  }
}
