// Doc: shared-state/streaming. Built the way the page reads: its src/agent/tools.ts snippet
// (verbatim) in the quickstart's agent. The snippet calls `update(state, ...)` and
// `state.get()`; the page never defines `state` or `update` (the Shared State page shows
// `update` and the StateAccess type, not where the accessor comes from).
// ADDED: the imports, the quickstart's Assistant as class SharedStateStreaming (served at
// /agents/shared-state-streaming), and the `tools` object the `write_document` entry sits in.
import { Agent } from "agents";
import { withAGUI, type AGUIRun } from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText, tool, parsePartialJson } from "ai";
import { z } from "zod";

type State = Record<string, unknown>;

export class SharedStateStreaming extends withAGUI(Agent<Env, State>) {
  onAGUIRun(run: AGUIRun<State>) {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    // Doc: src/agent/tools.ts, verbatim (the `let` line here, the tool entry below)
    // write_document streams the document into state while the model is still
    // writing the call's arguments (shared-state-streaming).
    let documentArgs = "";

    return streamText({
      model: openai("gpt-6-luna"),
      ...run.streamTextOptions({
        instructions: "You are a helpful assistant embedded in a CopilotKit app.",
        tools: {
          write_document: tool({
            description:
              "Write a document for the user. Call this whenever the user asks you to write, draft, or revise any piece of text (a poem, email, essay, summary, etc.). Pass the FULL content as a single string in the `document` argument — the document lives in shared state and the UI renders it live; never paste it into a chat message.",
            inputSchema: z.object({
              document: z
                .string()
                .describe("The full document content as a single string."),
            }),
            onInputStart: () => {
              documentArgs = "";
            },
            // The document reaches the page as the model writes it, not only once
            // the call is complete.
            onInputDelta: async ({ inputTextDelta }) => {
              documentArgs += inputTextDelta;
              const { value } = await parsePartialJson(documentArgs);
              const document = (value as { document?: unknown } | undefined)
                ?.document;
              if (typeof document === "string" && document !== state.get().document) {
                update(state, { document });
              }
            },
            execute: async ({ document }) => {
              // Usually streamed in full already; write only what is still missing.
              if (state.get().document !== document) update(state, { document });
              return "Document written to shared state.";
            },
          }),
        },
      }),
    });
  }
}
