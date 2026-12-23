// Components as Tools (generative-ui/tool-based). The page shows only the onAGUIRun body "in the
// quickstart's agent"; the class around it is the quickstart's Assistant.
// ADDED: imports, State and the class (the quickstart's src/index.ts), named for this page.
import { Agent } from "agents";
import { withAGUI, type AGUIRun } from "@ag-ui/cloudflare-agents";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

type State = Record<string, unknown>;

export class GenUiToolBased extends withAGUI(Agent<Env, State>) {
  // Doc: src/index.ts on the Components as Tools page, verbatim.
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
