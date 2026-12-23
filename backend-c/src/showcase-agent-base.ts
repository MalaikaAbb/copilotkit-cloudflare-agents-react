// ADDED: the pages' agents.ts snippets show only `onAGUIRun` (verbatim below) and the subclasses
// (`Interrupt extends ShowcaseAgentBase`); the base class and the members onAGUIRun calls
// (prompt, tools, model, modelTools, approvalRequired, providerOptions, maxSteps) are never shown.
// Filled from the showcase's src/agent/agents.ts + model.ts, without its header forwarding
// (the Sub-Agents page says to leave that out) and with the key read the quickstart's way.
import { Agent } from "agents";
import { withAGUI } from "@ag-ui/cloudflare-agents";
import type { AGUIRun } from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { stepCountIs, streamText } from "ai";
import type { LanguageModel, ToolSet } from "ai";

export type ShowcaseState = Record<string, unknown>;
export type Run = AGUIRun<ShowcaseState>;
type ProviderOptions = Parameters<typeof streamText>[0]["providerOptions"];

/** What every agent shares: the model, the page's tools, the run loop. */
export abstract class ShowcaseAgentBase extends withAGUI(Agent<Env, ShowcaseState>) {
  initialState: ShowcaseState = {};

  /** The agent's own instructions. */
  protected abstract readonly prompt: string;

  /** Model steps per run: tool calls plus the closing message. */
  protected readonly maxSteps: number = 10;

  /** The agent's server tools. */
  protected tools(_run: Run): ToolSet {
    return {};
  }

  /** Server tools that wait for the user (AI SDK `toolApproval`: an AG-UI interrupt). */
  protected readonly approvalRequired: string[] = [];

  /** The tools the model may call. */
  protected modelTools(tools: ToolSet): ToolSet {
    return tools;
  }

  /** Chat Completions, so tool arguments stream; the quickstart's model and key. */
  protected model(_run: Run): LanguageModel {
    return createOpenAI({ apiKey: this.env.OPENAI_API_KEY }).chat("gpt-6-luna");
  }

  /** gpt-6-luna reasons by default; the showcase's chat agents run it with reasoning off. */
  protected providerOptions(): ProviderOptions {
    return { openai: { reasoningEffort: "none" } };
  }

  // Doc (agents.ts, verbatim):
  onAGUIRun(run: Run) {
    const options = run.streamTextOptions({
      instructions: this.prompt,
      tools: this.tools(run),
    });
    return streamText({
      model: this.model(run),
      ...options,
      tools: this.modelTools(options.tools),
      toolApproval: Object.fromEntries(
        this.approvalRequired.map((name) => [name, "user-approval" as const]),
      ),
      providerOptions: this.providerOptions(),
      stopWhen: stepCountIs(this.maxSteps),
    });
  }

  /** The state accessor the tools write through. */
  protected stateAccess() {
    return {
      get: () => this.state,
      set: (state: ShowcaseState) => this.setState(state),
    };
  }
}
