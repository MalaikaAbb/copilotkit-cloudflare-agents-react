// Doc: multi-agent/subagents src/agent/tools.ts, verbatim (the sub-agent tool and the three
// supervisor entries), plus the StateAccess / update helpers from the Shared State page's tools.ts.
// ADDED: the imports, and `subagentTools(...)`, the function the three entries sit in, which
// the page doesn't show (shape taken from the showcase's showcaseTools({ state, model, providerOptions })).
import { generateText, tool } from "ai";
import type { LanguageModel, ToolSet } from "ai";
import { z } from "zod";
import { SUBAGENT_SYSTEM_PROMPTS } from "./prompts";

// Doc: shared-state tools.ts (1 of 2), verbatim
/** The shared state the shared agent's tools read and write. */
export type ShowcaseState = Record<string, unknown>;

/** How a tool reaches the thread's state (the agent's `state` / `setState`). */
export interface StateAccess {
  get(): ShowcaseState;
  set(state: ShowcaseState): void;
}

/** Writes `patch` over the current state. */
function update(state: StateAccess, patch: ShowcaseState): void {
  state.set({ ...state.get(), ...patch });
}

// Doc: multi-agent/subagents src/agent/tools.ts, verbatim
/** Result text of a sub-agent call whose model request failed. */
export const SUBAGENT_FAILURE_PREFIX = "Sub-agent call failed";

type SubagentName = keyof typeof SUBAGENT_SYSTEM_PROMPTS;

interface Delegation {
  id: string;
  sub_agent: SubagentName;
  task: string;
  status: "completed" | "failed";
  result: string;
}

/**
 * One sub-agent: a single model call with its own system prompt. The
 * delegation lands in `state.delegations`, which the sub-agents page renders
 * as a live log.
 */
function subagentTool(
  name: SubagentName,
  description: string,
  model: () => LanguageModel,
  providerOptions: Parameters<typeof generateText>[0]["providerOptions"],
  state: StateAccess,
) {
  return tool({
    description,
    inputSchema: z.object({
      task: z.string().describe("The brief to hand off."),
    }),
    execute: async ({ task }, { abortSignal }) => {
      let delegation: Delegation;
      try {
        const { text } = await generateText({
          model: model(),
          system: SUBAGENT_SYSTEM_PROMPTS[name],
          prompt: task,
          providerOptions,
          abortSignal,
        });
        delegation = {
          id: crypto.randomUUID(),
          sub_agent: name,
          task,
          status: "completed",
          result: text.trim() || "(sub-agent returned no content)",
        };
      } catch (error) {
        const kind = error instanceof Error ? error.name : "Error";
        delegation = {
          id: crypto.randomUUID(),
          sub_agent: name,
          task,
          status: "failed",
          result: `${SUBAGENT_FAILURE_PREFIX} (${kind}).`,
        };
      }
      const previous = state.get().delegations;
      update(state, {
        delegations: [...(Array.isArray(previous) ? previous : []), delegation],
      });
      return delegation.result;
    },
  });
}

export function subagentTools({
  state,
  model,
  providerOptions,
}: {
  state: StateAccess;
  model: () => LanguageModel;
  providerOptions?: Parameters<typeof generateText>[0]["providerOptions"];
}): ToolSet {
  return {
    research_agent: subagentTool(
      "research_agent",
      "Delegate a research task to the research sub-agent. Use for gathering facts, background, definitions, statistics. Returns a bulleted list of key facts.",
      model,
      providerOptions,
      state,
    ),
    writing_agent: subagentTool(
      "writing_agent",
      "Delegate a drafting task to the writing sub-agent. Use for producing a polished paragraph, draft, or summary. Pass relevant facts inside `task`.",
      model,
      providerOptions,
      state,
    ),
    critique_agent: subagentTool(
      "critique_agent",
      "Delegate a critique task to the critique sub-agent. Use for reviewing a draft and suggesting concrete improvements.",
      model,
      providerOptions,
      state,
    ),
  };
}
