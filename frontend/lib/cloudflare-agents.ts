// ADDED: the Voice page's route and transcription service import `cloudflareAgent`,
// `withForwardedHeaders` and `probeHeaderFetch` from "@/lib/cloudflare-agents", a module no page
// shows (it is the showcase's helper). Minimal stand-in:
//   cloudflareAgent(name)  -> an AG-UI HttpAgent for the Worker's agent at /agents/<name>
//                             (group A page Worker, port 8661; the quickstart's toThreadRequest
//                             moves the thread id into the path)
//   withForwardedHeaders   -> runs the handler unchanged (no headers to forward outside the showcase)
//   probeHeaderFetch       -> plain fetch (the showcase's test-probe headers do not exist here)
import { HttpAgent } from "@ag-ui/client";
import type { NextRequest } from "next/server";

const WORKER_URL = "http://localhost:8661"; // ADDED: group A page Worker (never 8000)

export function cloudflareAgent(name: string): HttpAgent {
  return new HttpAgent({ url: `${WORKER_URL}/agents/${name}` });
}

export function withForwardedHeaders<T>(_req: NextRequest, handler: () => T): T {
  return handler();
}

export const probeHeaderFetch: typeof fetch = (input, init) => fetch(input, init);
