// Doc: shared-state. Built the way the page reads: its tools.ts snippets (verbatim) in the
// quickstart's agent. The page never shows where the tools' `state` accessor comes from
// ("The showcase hands its tools a small accessor over this.state and this.setState()").
// ADDED: the imports, the quickstart's Assistant as class SharedStateReadWrite (served at
// /agents/shared-state-read-write), and the `tools` object the page's `set_notes` entry sits in.
import { Agent } from "agents";
import { withAGUI, type AGUIRun } from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText, tool } from "ai";
import { z } from "zod";

// Doc: tools.ts (1 of 2), verbatim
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

export class SharedStateReadWrite extends withAGUI(Agent<Env, ShowcaseState>) {
  // ADDED: "Declare its starting value as the agent's initialState" (no value given).
  initialState: ShowcaseState = {};

  onAGUIRun(run: AGUIRun<ShowcaseState>) {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    return streamText({
      model: openai("gpt-6-luna"),
      ...run.streamTextOptions({
        instructions: "You are a helpful assistant embedded in a CopilotKit app.",
        tools: {
          // Doc: tools.ts (2 of 2), verbatim
          set_notes: tool({
            description:
              "Replace the notes array in shared state with the full updated list. Use whenever the user asks you to remember something. ALWAYS pass the FULL notes list (existing + new), not a diff. Keep each note short (< 120 chars).",
            inputSchema: z.object({
              notes: z
                .array(z.string())
                .describe("The complete updated list of short note strings."),
            }),
            execute: async ({ notes }) => {
              update(state, { notes });
              return `Notes updated. Tracking ${notes.length} note(s).`;
            },
          }),
        },
      }),
    });
  }
}
