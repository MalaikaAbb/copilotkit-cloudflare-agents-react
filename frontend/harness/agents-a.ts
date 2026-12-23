// HARNESS: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Every page agent of group A is a Durable Object class in backend-a/ (port 8661), served at /agents/<class in kebab case>.
import { HttpAgent } from "@ag-ui/client";

const W = "http://localhost:8661"; // HARNESS: group A Worker (never 8000)
const at = (path: string) => new HttpAgent({ url: `${W}/agents/${path}` });

export const harnessAgents: Record<string, HttpAgent> = {
  agentic_chat: at("agentic-chat"), // prebuilt-components/chat
  "prebuilt-sidebar": at("prebuilt-sidebar"), // prebuilt-components/sidebar
  "prebuilt-popup": at("prebuilt-popup"), // prebuilt-components/popup
  "chat-customization-css": at("chat-customization-css"), // custom-look-and-feel/css
  "chat-slots": at("chat-slots"), // custom-look-and-feel/slots
  "headless-simple": at("headless-simple"), // custom-look-and-feel/headless-ui
  "headless-complete": at("headless-complete"), // custom-look-and-feel/headless-ui
  "reasoning-default": at("reasoning-default"), // generative-ui/reasoning, reasoning-messages
  "reasoning-custom": at("reasoning-custom"), // generative-ui/reasoning, reasoning-messages
  "my-agent": at("my-agent"), // multimodal-attachments
  frontend_tools: at("frontend-tools"), // frontend-tools
};
// Not here: chat-controls, markdown and inspector pages use the root layout's "assistant" (quickstart
// Worker); voice and the threads pages register their agents in their own runtime routes.
