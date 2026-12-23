// HARNESS: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Every page agent of group C is a Durable Object class in backend-c/ (port 8663), served at /agents/<class in kebab case>.
import { HttpAgent } from "@ag-ui/client";

const W = "http://localhost:8663"; // HARNESS: group C Worker (never 8000)
const at = (path: string) => new HttpAgent({ url: `${W}/agents/${path}` });

export const harnessAgents: Record<string, HttpAgent> = {
  "shared-state-read-write": at("shared-state-read-write"), // shared-state (backend-c/src/shared-state.ts)
  "shared-state-streaming": at("shared-state-streaming"), // shared-state/streaming
  "readonly-state-agent-context": at("readonly-state-agent-context"), // shared-state/agent-readonly
  "hitl-in-chat": at("hitl-in-chat"), // human-in-the-loop
  "gen-ui-interrupt": at("interrupt"), // human-in-the-loop/useInterrupt (the doc's Interrupt agent)
  "interrupt-headless": at("interrupt"), // human-in-the-loop/headless (same agent, as in the showcase)
  subagents: at("subagents"), // multi-agent/subagents
};
