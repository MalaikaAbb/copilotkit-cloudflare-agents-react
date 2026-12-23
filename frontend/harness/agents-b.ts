// HARNESS: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Every page agent of group B is a Durable Object class in backend-b/ (port 8662), served at /agents/<class in kebab case>.
import { HttpAgent } from "@ag-ui/client";

const W = "http://localhost:8662"; // HARNESS: group B Worker (never 8000)
const at = (path: string) => new HttpAgent({ url: `${W}/agents/${path}` });

export const harnessAgents: Record<string, HttpAgent> = {};
void at;
