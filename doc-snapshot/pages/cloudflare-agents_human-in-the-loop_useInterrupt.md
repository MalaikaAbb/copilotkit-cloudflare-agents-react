# Pausing the Agent for Input

> Pause an agent run mid-tool, hand control to a custom React component, and resume with the user's answer.

<!-- interactive demo: gen-ui-interrupt -->

## What is this? [#what-is-this]

Some agent steps need a person's answer before the run can continue, such as
approving a payment or picking a meeting time. `useInterrupt` pauses the run,
shows your React component, and resumes the run with the answer. How the pause
works depends on your agent framework.

This framework ships a first-class interrupt primitive that lets running
work suspend itself and hand control to the client: `interrupt()` in
[LangGraph](https://docs.langchain.com/oss/python/langgraph/interrupts),
[interrupts in AWS Strands](https://strandsagents.com/docs/user-guide/concepts/interrupts/),
a tool that returns `suspend()` in Mastra, or a `@human_feedback` step in a
CrewAI Flow.
The run is frozen server-side until the client resolves the interrupt with a
payload. Then the run resumes, and the agent receives that payload as the
answer.

CopilotKit's `useInterrupt` is the frontend half of that contract: it
subscribes to the paused run, renders whatever component you give it,
and calls the agent back with the user's answer.

## When should I use this? [#when-should-i-use-this]

Reach for `useInterrupt` when the pause is a **checkpoint in your
agent code** where the code path _must_ stop and wait for a human,
not an LLM-initiated tool call. Typical cases:

- A sensitive action (payments, irreversible writes) must be approved
- A required piece of state isn't known and can only be collected from the user
- The agent explicitly reaches an approval node in a longer workflow
- You want the server-side contract to be an interrupt that resumes with a payload

For LLM-initiated pauses where the model decides on the fly to ask
the user, prefer [`useHumanInTheLoop`](../human-in-the-loop).

## The backend: pause the run in your agent [#the-backend-pause-the-run-in-your-agent]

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

In the tool or step that needs the user's answer, call your framework's
interrupt primitive with the data your UI needs: `interrupt()` in LangGraph,
`suspend()` in Mastra, or a `@human_feedback` step in a CrewAI Flow. The
example agent does this in its `schedule_meeting` tool:

```typescript title="src/agent/agents.ts"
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
```

The run stops here until the client resolves the interrupt. The resolve
payload comes back to the agent as the answer: the return value of
`interrupt()` in LangGraph, `resumeData` in Mastra, or the
`HumanFeedbackResult` that the next step of a CrewAI Flow receives. The
example turns that value into a string for the model.

Two things to note:

- The payload (`{"topic": topic, "attendee": attendee}`) is what the
  frontend reads off the interrupt. Keep it a plain, serializable object.
  It's the "pause-time context" the UI needs to render.
- The return-side contract (`{chosen_label, chosen_time}` or
  `{cancelled: true}`) is entirely yours. The client can send anything
  as the resolve payload; the tool is the one that gives it meaning.

## The frontend: `useInterrupt` render prop [#the-frontend-useinterrupt-render-prop]

On the client you register a `useInterrupt` hook per agent. When the
paused run arrives, `render` receives both the raw `event` and the
`interrupt` itself, and `resolve(...)` is how you resume the run. Your agent
framework decides where the payload sits:

- Custom-event interrupt (`on_interrupt`): `event.value`.
- Standard AG-UI interrupt: `interrupt.metadata`, or a JSON string in
  `interrupt.message`.

```typescript title="src/app/demos/gen-ui-interrupt/page.tsx"
import {
  CopilotKit,
  CopilotChat,
  useInterrupt,
} from "@copilotkit/react-core/v2";
import type { TimeSlot } from "./_components/time-picker-card";
import { TimePickerCard } from "./_components/time-picker-card";
import { generateFallbackSlots } from "../_shared/interrupt-fallback-slots";
import { approveSlot, cancelBooking } from "../_shared/interrupt-approval";
import { useGenUiInterruptSuggestions } from "./suggestions";

// What the picker shows: the paused `schedule_meeting` call's arguments. The
// tool takes only a topic and an attendee, so `slots` stays empty and the
// picker falls back to generated slots.
type SchedulingPayload = {
  topic?: string;
  attendee?: string;
  slots?: TimeSlot[];
};

// `schedule_meeting` needs approval (AI SDK `toolApproval`), so
// @ag-ui/cloudflare-agents ends the run with a `tool_approval` interrupt
// before the tool runs. Its `metadata.tool_input` holds the call's arguments.
function readSchedulingPayload(
  interrupt: { metadata?: unknown } | null | undefined,
): SchedulingPayload {
  const input = (interrupt?.metadata as { tool_input?: unknown } | undefined)
    ?.tool_input;
  return input && typeof input === "object" && !Array.isArray(input)
    ? (input as SchedulingPayload)
    : {};
}

export default function GenUiInterruptDemo() {
  return (
    <CopilotKit runtimeUrl="/api/copilotkit" agent="gen-ui-interrupt">
      <div className="flex justify-center items-center h-screen w-full">
        <div className="h-full w-full max-w-4xl">
          <Chat />
        </div>
      </div>
    </CopilotKit>
  );
}

function Chat() {
  // The failure banner lives OUTSIDE the interrupt element on purpose. The hook
  // caches the element it rendered, so a picker already on screen never sees an
  // updated prop: a flag threaded into the card would keep showing a stale
  // failure on the NEXT booking, before that booking's resume has even started.
  const [resumeFailed, setResumeFailed] = useState(false);

  return (
    <div className="flex h-full flex-col">
      {resumeFailed && (
        <div
          role="alert"
          data-testid="time-picker-resume-error"
          className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          Your previous selection could not be sent. Please try booking again.
        </div>
      )}
      <div className="min-h-0 flex-1">
        <InterruptChat setResumeFailed={setResumeFailed} />
      </div>
    </div>
  );
}

function InterruptChat({
  setResumeFailed,
}: {
  setResumeFailed: (failed: boolean) => void;
}) {
  useGenUiInterruptSuggestions();

  // Native interrupt path. The run finishes with `outcome.type ===
  // "interrupt"` before `schedule_meeting` runs. `resolve(...)` approves the
  // call with the picked slot as its value, which the tool reads from the run
  // (src/agent/scheduling.ts), or denies it when the user cancels.
  useInterrupt({
    agentId: "gen-ui-interrupt",
    renderInChat: true,
    render: ({ interrupt, resolve }) => {
      const payload = readSchedulingPayload(interrupt);
      const slots =
        payload.slots && payload.slots.length > 0
          ? payload.slots
          : generateFallbackSlots();
      return (
        <TimePickerCard
          topic={payload.topic ?? "a call"}
          attendee={payload.attendee}
          slots={slots}
          onSubmit={(result) => {
            setResumeFailed(false);
            // Defer resolve so React commits the picked/cancelled badge before
            // useInterrupt clears the interrupt element (a single rAF is not
            // reliable: it can fire before React's commit). The rejection is
            // re-surfaced rather than dropped, because the card has already
            // shown a green "Booked" badge by then and a silently failed
            // resume would leave the user reading a success that never
            // happened.
            window.setTimeout(() => {
              const answer =
                "cancelled" in result ? cancelBooking() : approveSlot(result);
              void resolve(answer).catch((error: unknown) => {
                setResumeFailed(true);
                queueMicrotask(() => {
                  throw error;
                });
              });
            }, 500);
          }}
        />
      );
    },
  });
```

Whatever you pass to `resolve` is sent back to the agent as the answer to
the matching interrupt, for example the return value of `interrupt(...)` in
LangGraph.

Ask the agent to book a call. The time picker appears in the chat. Pick a
slot, and the agent confirms the booked time.

### Key props [#key-props]

- **`agentId`**: must match a runtime-registered agent. If omitted, the
  hook uses the agent of the surrounding chat configuration, then the
  `agentId` set on `CopilotKitProvider`, then `"default"`. A mismatch
  means the interrupt never fires.
- **`render`**: receives `{ event, interrupt, resolve }`.
- **`renderInChat`**: when `true` (as above), the picker appears inline
  in the chat transcript, between the paused assistant turn and the
  still-pending continuation. To show it outside the chat, see
  [Headless interrupts](./headless).

## Multiple interrupts? Add a type and gate with `enabled` [#multiple-interrupts-add-a-type-and-gate-with-enabled]

If your agent issues more than one kind of interrupt (e.g. `"ask"` vs
`"approval"`), tag each with a `type` field on the payload and install
one `useInterrupt` per shape, each gated by an `enabled` predicate:

```tsx
// The LangGraph adapter sends `event.value` as a JSON string.
const readValue = (value: unknown) =>
  typeof value === "string" ? JSON.parse(value) : value;

useInterrupt({
  agentId: "gen-ui-interrupt",
  enabled: (event) => readValue(event.value).type === "ask",
  render: ({ event, resolve }) => (
    <AskCard question={readValue(event.value).content} onAnswer={resolve} />
  ),
});

useInterrupt({
  agentId: "gen-ui-interrupt",
  enabled: (event) => readValue(event.value).type === "approval",
  render: ({ event, resolve }) => (
    <ApproveCard content={readValue(event.value).content} onAnswer={resolve} />
  ),
});
```

## Preprocess with `handler` [#preprocess-with-handler]

For cases where the interrupt can sometimes be resolved _without_ user
input (e.g. the current user already has permission), pass a `handler`
that runs before `render`. The handler can call `resolve(...)` itself
to resume the agent early. The interrupt card unmounts when the resume
run starts. Or return a value that `render` receives as `result`:

```tsx
useInterrupt({
  agentId: "gen-ui-interrupt",
  handler: async ({ event, resolve }) => {
    const value =
      typeof event.value === "string" ? JSON.parse(event.value) : event.value;
    const dept = await lookupUserDepartment();
    if (value.accessDepartment === dept || dept === "admin") {
      resolve({ code: "AUTH_BY_DEPARTMENT" });
      return; // agent will resume; card unmounts when the run starts
    }
    return { dept };
  },
  render: ({ result, event, resolve }) => (
    <RequestAccessCard
      dept={result?.dept}
      onRequest={() => resolve({ code: "REQUEST_AUTH" })}
      onCancel={() => resolve({ code: "CANCEL" })}
    />
  ),
});
```

## AG-UI standard interrupt flow vs. custom-event flow [#ag-ui-standard-interrupt-flow-vs-custom-event-flow]

This section is a reference for developers who write `render` code for their
own agent. The [`useInterrupt` reference](/reference/hooks/useInterrupt) lists
every option. `useInterrupt` handles two kinds of interrupt, and your agent
framework decides which kind it sends.

### Standard flow (`RUN_FINISHED` with `outcome.type === "interrupt"`) [#standard-flow-run_finished-with-outcometype--interrupt]

When the agent backend conforms to the AG-UI protocol, it signals an interrupt
by emitting a `RUN_FINISHED` event whose outcome carries the interrupts array:

```
outcome.type === "interrupt"
outcome.interrupts  // Interrupt[]
```

The hook detects this on `onRunFinishedEvent` and exposes the interrupts on the
render props **after** `onRunFinalized` fires. Your `render` function receives:

- **`interrupt`**: the primary `Interrupt` (`interrupts[0]`), with shape
  `{ id, reason, message?, toolCallId?, responseSchema?, expiresAt?, metadata? }`.
- **`interrupts`**: the full open set (usually one, but multi-interrupt is
  supported, as described below).
- **`resolve(payload?, interruptId?)`**: records `{ status: "resolved", payload }`
  for the targeted interrupt (defaults to the primary). The agent run resumes
  once every open interrupt has a response.
- **`cancel(interruptId?)`**: records `{ status: "cancelled" }` for the
  targeted interrupt. Same accumulate-then-submit logic applies.

Each resume entry carries the interrupt `id`, the status, and your payload.
`resolve` and `cancel` send no `metadata`.

### Custom-event flow (`on_interrupt`) [#custom-event-flow-on_interrupt]

Agents that emit a custom `on_interrupt` event use this flow. The LangGraph
adapter emits this event by default. The hook detects this on `onCustomEvent` and sets
`interrupt` to `null` and `interrupts` to `[]`. The payload is in
`event.value`. Calling `resolve(payload)` resumes via `forwardedProps.command`
(the custom-event resume mechanism). `cancel()` dismisses the interrupt without
resuming. The agent never receives a response.

### Priority [#priority]

If both signals appear on the same run, the standard flow wins.

### Approve / Cancel example [#approve--cancel-example]

```tsx
function ApprovalInterrupt() {
  useInterrupt({
    render: ({ interrupt, resolve, cancel }) => (
      <div className="p-3 border rounded">
        <p>{interrupt?.message ?? "Approve this action?"}</p>
        <div className="mt-2 flex gap-2">
          <button onClick={() => resolve({ approved: true })}>Approve</button>
          <button onClick={() => cancel()}>Cancel</button>
        </div>
      </div>
    ),
  });
  return null;
}
```

`resolve({ approved: true })` records a resolved entry and submits the `resume`
array to the agent. `cancel()` records a cancelled entry and does the same.
Both return the `RunAgentResult` once the run restarts.

### Multi-interrupt behavior [#multi-interrupt-behavior]

Some agents issue more than one interrupt in a single run (e.g. two independent
approvals). Each interrupt has its own `id`. Address them individually:

```tsx
useInterrupt({
  render: ({ interrupts, resolve, cancel }) => (
    <ul>
      {interrupts.map((i) => (
        <li key={i.id}>
          {i.message}
          <button onClick={() => resolve({ ok: true }, i.id)}>Approve</button>
          <button onClick={() => cancel(i.id)}>Cancel</button>
        </li>
      ))}
    </ul>
  ),
});
```

The agent run only resumes once **every** open interrupt has been addressed.
Calling `resolve` or `cancel` with a specific `interruptId` marks that interrupt
done; the hook auto-submits the accumulated responses when the last one is
addressed. If you omit `interruptId`, the primary interrupt (`interrupts[0]`)
is targeted.

### `responseSchema`: surface only, no client-side validation [#responseschema-surface-only-no-client-side-validation]

The `Interrupt` type exposes a `responseSchema` field (a JSON Schema object)
that the agent can use to describe the expected payload shape. `useInterrupt`
surfaces this field on `interrupt.responseSchema` for your UI to read
(e.g. to drive a form), but it does **not** validate `resolve` payloads against
it. Validation is the agent's responsibility on resume.
