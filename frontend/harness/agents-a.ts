// HARNESS: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Every page agent of group A is a Durable Object class in backend-a/ (port 8661), served at /agents/<class in kebab case>.
import { HttpAgent } from "@ag-ui/client";

const W = "http://localhost:8661"; // HARNESS: group A Worker (never 8000)
const at = (path: string) => new HttpAgent({ url: `${W}/agents/${path}` });

export const harnessAgents: Record<string, HttpAgent> = {};
void at;
