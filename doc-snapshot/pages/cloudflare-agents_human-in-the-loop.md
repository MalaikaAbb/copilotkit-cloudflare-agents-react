# HITL Overview

> Allow your agent and users to collaborate on complex tasks.

<!-- interactive demo: hitl-in-chat -->

<Callout type="info" title="See this in Inspector">
  Open Inspector on localhost. Go to **Inspect**, then **Frontend Tools**.
  Your tool and its schema are listed.

  More detail: [Inspector](/cloudflare-agents/inspector).
</Callout>

## What is this? [#what-is-this]

Human-in-the-loop (HITL) lets an agent pause mid-run to collect input,
confirmation, or a choice from the user, then resume with that answer
folded back into its reasoning. It's what turns an autonomous workflow
into a collaborative one: the agent keeps its context, the user keeps
the steering wheel.

<video
  src="https://cdn.copilotkit.ai/docs/copilotkit/images/coagents/human-in-the-loop-example.mp4"
  className="rounded-lg shadow-xl"
  loop
  playsInline
  controls
  autoPlay
  muted
/>

## When should I use this? [#when-should-i-use-this]

Use HITL when you need:

- **Quality control**: a human gate at high-stakes decision points.
- **Missing input**: the agent needs a value only the user knows, such as a meeting time.
- **Risky actions**: the agent must get a yes before it sends, pays, or deletes.
- **Expert input**: the user supplies domain knowledge the model lacks.

## Two patterns for HITL in CopilotKit [#two-patterns-for-hitl-in-copilotkit]

CopilotKit ships two complementary ways to pause an agent turn and ask
the human something. They look similar from the outside (the chat
pauses, a custom component appears, the user answers, the run resumes)
but they're wired differently on the backend, and each has its own niche.

| Pattern | Who decides to pause? | Backend surface |
| --- | --- | --- |
| `useHumanInTheLoop` | The **LLM**, by calling a registered client-side tool | A frontend-only tool description (Zod schema + `render`) |
| `useInterrupt` | Your **agent code**, at a step that must stop for a person | An interrupt your agent emits, for example LangGraph `interrupt()` or Mastra `suspend()` |

**Pick `useHumanInTheLoop`** when the pause is an _agent-initiated_
decision (the model chose to ask the user) and you want the picker UI
inlined into the normal tool-call flow.

**Pick `useInterrupt`** when the pause is a checkpoint in your agent code:
the code path always requires a human answer, and the server-side contract is
an interrupt. On the Built-in Agent, interrupts are temporarily unavailable, so
use `useHumanInTheLoop` there.

<Steps>
  <Step>
    ### Install the Cloudflare Agents AG-UI adapter

    ```bash
    npm install agents @ag-ui/cloudflare-agents ai
    ```

  </Step>
  <Step>
    ### Ask for the human with a frontend tool

    The simplest route is an ordinary frontend tool. Register it in the
    browser with `useHumanInTheLoop`, or with `useFrontendTool` and an `async`
    handler that resolves once the user has answered. `run.streamTextOptions()`
    hands the tool to the model on every run. When the model calls it, the run
    ends and the browser asks the user. The answer goes back with the next
    request as the call's result, and the model continues from there.

    That leaves the agent with one job: knowing the tool exists and when to
    call it. Name it in the instructions you pass to `run.streamTextOptions()`,
    or a model that is never told about it may answer in prose.

  </Step>
  <Step>
    ### Or pause a server tool with tool approval

    When the backend decides it needs the user, put the tool under the AI
    SDK's tool approval: `toolApproval: { schedule_meeting: "user-approval" }`
    on `streamText` with AI SDK v7, or `needsApproval: true` on the tool with
    AI SDK v6. The AI SDK stops before the tool runs, and the adapter ends the
    AG-UI run with an interrupt for that call, which `useInterrupt` renders.
    The interrupt's `reason` is `"tool_approval"`, its `metadata` carries
    `tool_name` and the parsed `tool_input`, and its `responseSchema` asks for
    `{ "approved": boolean }`.

    The showcase's agents list the tools that need approval in
    `approvalRequired`, and the shared run loop turns that list into
    `toolApproval`:

~~~~typescript title="agents.ts"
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
~~~~

    The next request resumes the interrupt, and its answer has to decide.
    `true` or `{ "approved": true }` runs the tool before the model is called
    again. `false` or `{ "approved": false }` tells the model the tool did not
    run, and a nonempty `reason` beside `"approved": false` becomes the reason
    the model reads. A resume entry with `status: "cancelled"` (what
    `useInterrupt`'s `cancel()` sends) also skips the tool, but the model
    reads the adapter's fixed reason, `The user cancelled this tool call. It
    did not run.`, whatever the payload says. Any other answer is refused
    with a `RUN_ERROR` (code `INVALID_RESUME`), so nothing but a yes runs the
    tool.

  </Step>
  <Step>
    ### Hand the tool more than a yes or no

    An approval can carry a value, such as the slot the user picked. Declare
    the value's schema under the tool's name in the agent's `approvalValues`,
    and the interrupt's `responseSchema` asks for it beside the approval:
    `{ "approved": true, "value": ... }`. The showcase's `Interrupt` agent
    declares the picked slot:

~~~~typescript title="agents.ts"
/**
 * gen-ui-interrupt and interrupt-headless: `schedule_meeting` pauses for the
 * user's pick (AI SDK `toolApproval`, an AG-UI interrupt). Its approval
 * carries the picked slot (`approvalValues`): the pages approve with it, or
 * deny the call from Cancel, and the tool reads it from the run (see
 * ./scheduling.ts).
 */
export class Interrupt extends ShowcaseAgentBase {
  protected readonly prompt = INTERRUPT_SYSTEM_PROMPT;
  protected readonly approvalRequired = ["schedule_meeting"];
  approvalValues = { schedule_meeting: meetingChoice };

  protected tools(run: Run): ToolSet {
    return { schedule_meeting: scheduleMeetingTool(run) };
  }
}
~~~~

    The time picker approves with the slot it shows, and its Cancel button
    denies the call. Before the tool runs, the adapter checks the slot against
    the schema; an approval without a slot (a bare `true` too), or with one
    the schema refuses, is refused with `INVALID_RESUME`, and the approval
    keeps waiting.
    `schedule_meeting` then reads the slot with `run.approvalValue(toolCallId)`
    (`execute` gets the `toolCallId` as its second argument):

~~~~typescript title="scheduling.ts"
/** The slot the time picker approves `schedule_meeting` with. */
export const meetingChoice = z.object({
  chosen_time: z.string().describe("The picked slot, as an ISO date-time."),
  chosen_label: z
    .string()
    .optional()
    .describe("The slot as the picker showed it."),
});
export type MeetingChoice = z.infer<typeof meetingChoice>;

/**
 * `schedule_meeting`, paused for the user's pick (the `Interrupt` agent
 * requires approval for it, with a `meetingChoice` value). It runs once the
 * picker approved it, and reports the slot the approval carried.
 */
export function scheduleMeetingTool(run: Pick<AGUIRun, "approvalValue">) {
  return tool({
    description:
      "Ask the user to pick a meeting time, then confirm what was scheduled.",
    inputSchema: z.object({
      topic: z.string().describe("Short description of the meeting purpose."),
      attendee: z.string().optional().describe("Who the meeting is with."),
    }),
    execute: async ({ topic }, { toolCallId }) => {
      const choice = run.approvalValue<MeetingChoice>(toolCallId);
      return `Meeting scheduled for ${choice?.chosen_label || choice?.chosen_time}: ${topic}`;
    },
  });
}
~~~~

  </Step>
</Steps>

<Callout type="info" title="The Durable Object guards the approval">
  The agent records in its Durable Object which calls it paused, so a resume
  can only approve a call the model actually made, and an approved tool runs
  at most once, even if a retry answers the same approval again. Answer every
  waiting approval: a request that leaves one unanswered is refused with a
  `RUN_ERROR` (code `INVALID_RESUME`) before the model runs. For a tool whose
  effect must never repeat, also pass the tool call id (`execute`'s second
  argument has `toolCallId`) as the idempotency key of the API it calls.
</Callout>

## Pattern 1: `useHumanInTheLoop` (tool-based) [#pattern-1-usehumanintheloop-tool-based]

Register a HITL tool in your React app with `useHumanInTheLoop`.
When the LLM calls that tool, CopilotKit routes the call through your
`render` function, which shows a custom component and calls `respond`
with the user's answer. The agent sees the answer as the tool result and
continues from there.

```typescript title="src/app/demos/hitl-in-chat/page.tsx"
import React from "react";
import {
  CopilotKit,
  CopilotChat,
  useHumanInTheLoop,
  useConfigureSuggestions,
} from "@copilotkit/react-core/v2";
import { z } from "zod";
import type { TimeSlot } from "./time-picker-card";
import { TimePickerCard } from "./time-picker-card";

const DEFAULT_SLOTS: TimeSlot[] = [
  { label: "Tomorrow 10:00 AM", iso: "2026-04-19T10:00:00-07:00" },
  { label: "Tomorrow 2:00 PM", iso: "2026-04-19T14:00:00-07:00" },
  { label: "Monday 9:00 AM", iso: "2026-04-21T09:00:00-07:00" },
  { label: "Monday 3:30 PM", iso: "2026-04-21T15:30:00-07:00" },
];

export default function HitlInChatDemo() {
  return (
    <CopilotKit runtimeUrl="/api/copilotkit" agent="hitl-in-chat">
      <div className="flex justify-center items-center h-screen w-full">
        <div className="h-full w-full max-w-4xl">
          <Chat />
        </div>
      </div>
    </CopilotKit>
  );
}

function Chat() {
  useConfigureSuggestions({
    suggestions: [
      {
        title: "Book a call with sales",
        message:
          "Please book an intro call with the sales team to discuss pricing.",
      },
      {
        title: "Schedule a 1:1 with Alice",
        message: "Schedule a 1:1 with Alice next week to review Q2 goals.",
      },
    ],
    available: "always",
  });

  useHumanInTheLoop({
    agentId: "hitl-in-chat",
    name: "book_call",
    description:
      "Use this tool for ANY request to schedule, book, set up, arrange, or organize a call, meeting, 1:1, intro, sync, or chat — including phrasings like 'schedule a 1:1 with Alice', 'book a call', or 'set up a meeting'. It presents the user an in-chat time picker with candidate slots and returns their chosen time. ALWAYS prefer this tool over `schedule_meeting` or any other scheduling tool when the user wants to pick a meeting time in this conversation.",
    parameters: z.object({
      topic: z
        .string()
        .describe("What the call is about (e.g. 'Intro with sales')"),
      attendee: z
        .string()
        .describe("Who the call is with (e.g. 'Alice from Sales')"),
    }),
    render: ({ args, status, respond }: any) => (
      <TimePickerCard
        topic={args?.topic ?? "a call"}
        attendee={args?.attendee}
        slots={DEFAULT_SLOTS}
        status={status}
        onSubmit={(result) => respond?.(result)}
      />
    ),
  });
```

The sample imports `TimePickerCard` from its own file. The card renders the
slots and calls `onSubmit` with the user's choice. These are its props:

```typescript title="src/app/demos/hitl-in-chat/time-picker-card.tsx"
export interface TimePickerCardProps {
  topic: string;
  attendee?: string;
  slots: TimeSlot[];
  status: TimePickerStatus;
  onSubmit: (
    result: { chosen_time: string; chosen_label: string } | { cancelled: true },
  ) => void;
}
```

Each slot button calls `onSubmit({ chosen_time: s.iso, chosen_label: s.label })`.
The "None of these work" button calls `onSubmit({ cancelled: true })`. The full
file is in the Code view of the demo at the top of this page.

The picker UI is fed a static list of candidate slots. This is just
data the demo page owns, so you can swap in real availability, a
calendar API, or anything else:

```typescript title="src/app/demos/hitl-in-chat/page.tsx"
import React from "react";
import {
  CopilotKit,
  CopilotChat,
  useHumanInTheLoop,
  useConfigureSuggestions,
} from "@copilotkit/react-core/v2";
import { z } from "zod";
import type { TimeSlot } from "./time-picker-card";
import { TimePickerCard } from "./time-picker-card";

const DEFAULT_SLOTS: TimeSlot[] = [
  { label: "Tomorrow 10:00 AM", iso: "2026-04-19T10:00:00-07:00" },
  { label: "Tomorrow 2:00 PM", iso: "2026-04-19T14:00:00-07:00" },
  { label: "Monday 9:00 AM", iso: "2026-04-21T09:00:00-07:00" },
  { label: "Monday 3:30 PM", iso: "2026-04-21T15:30:00-07:00" },
];
```

## Pattern 2: `useInterrupt` (agent-paused) [#pattern-2-useinterrupt-agent-paused]

With an interrupt, your agent code enforces the pause, for example with
LangGraph's `interrupt()`:

1. A node calls `interrupt({...})`, and the run stops.
2. The client receives the payload and renders your UI.
3. The user answers, and the run resumes with the answer.

CopilotKit's `useInterrupt` hook is the render contract.

See the [`useInterrupt` deep dive](/cloudflare-agents/human-in-the-loop/useInterrupt) for
the full walkthrough, including the backend tool and render-prop wiring.

<!-- interactive demo: gen-ui-interrupt -->

## Going headless [#going-headless]

Both patterns above ship with a `render` prop. CopilotKit handles the
"when to show the picker" logic for you. If you want to drive
interrupt resolution from a custom UI that lives anywhere in the tree
(not necessarily inside a chat), see the
[headless interrupts guide](/cloudflare-agents/human-in-the-loop/headless). It shows
how to compose `useAgent`, `agent.subscribe`, and `copilotkit.runAgent`
to build your own `useInterrupt` equivalent.

<IntegrationGrid path="human-in-the-loop" />
