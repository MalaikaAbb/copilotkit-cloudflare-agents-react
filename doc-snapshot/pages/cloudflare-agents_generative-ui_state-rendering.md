# State Rendering

> Render your agent's state with custom UI components in real-time.

<!-- interactive demo: shared-state-streaming -->

## What is this? [#what-is-this]

State rendering lets you build UI that reflects your agent's state in real-time. As your agent progresses through nodes and emits state updates, your frontend renders those changes, showing progress, drafts, or intermediate results.

## When should I use this? [#when-should-i-use-this]

Use state rendering when you want to:

- Show real-time progress (e.g. "Researching... 2/5 complete")
- Display drafts that update as the agent works
- Build dashboards that reflect agent state
- Render structured output outside of the chat

## How it works in code [#how-it-works-in-code]

<Steps>
  <Step>
    ### The agent's state is the thread's state

    Each thread is one Durable Object, and the agent's `state` is that
    thread's AG-UI shared state. Edits the page makes with `agent.setState`
    arrive with the next run and are saved into the Durable Object, so a page
    that comes back to the thread gets the state back. Declare its starting
    value as the agent's `initialState`.

  </Step>
  <Step>
    ### The model reads it from its instructions

    `run.streamTextOptions()` adds the shared state to the instructions as
    JSON on every run, under
    `Shared state (the application shows it to the user and can change it):`,
    so the model always sees the current value, including the user's latest
    edits. Say in your instructions what each key means. Pass `state: false`
    to `run.streamTextOptions()` to leave the state out.

  </Step>
  <Step>
    ### Write state from a server tool

    A server tool writes the state with the agent's `this.setState()`. Every
    call during a run streams a `STATE_SNAPSHOT` to the page at once, so any
    component subscribed with `useAgent` re-renders while the agent is still
    running, and the Durable Object keeps the new value. The showcase hands its
    tools a small accessor over `this.state` and `this.setState()` and merges
    each write into the current state:

~~~~typescript title="tools.ts"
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
~~~~

~~~~typescript title="tools.ts"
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
~~~~

  </Step>
</Steps>

<Callout type="info" title="An empty state from the page means none">
  A page that sends `{}` has no state of its own yet: it is what every new
  client sends, so the thread's state comes back instead of being wiped. To
  clear the state from the page, send its empty shape, such as
  `{ notes: [] }`. The agent can always replace it with `this.setState()`.
</Callout>

1. On the backend, write the value to a key in the
   [agent state](/cloudflare-agents/shared-state). To stream a tool argument into a state key
   token by token, see [State Streaming](/cloudflare-agents/shared-state/streaming).
2. On the frontend, import `useAgent` from `@copilotkit/react-core/v2`:

   ```tsx
   import { useAgent, UseAgentUpdate } from "@copilotkit/react-core/v2";
   ```

3. Subscribe to the agent state. Each time the state changes, your component
   renders again with the latest value:

   ```typescript title="src/app/demos/shared-state-streaming/page.tsx"
     // Subscribe to BOTH state changes and run-status changes. The former
     // drives the per-token document rerender; the latter toggles the
     // "LIVE" badge when the agent starts / stops.
     const { agent } = useAgent({
       agentId: "shared-state-streaming",
       updates: [UseAgentUpdate.OnStateChanged, UseAgentUpdate.OnRunStatusChanged],
     });
   ```

4. Read the key from `agent.state` and render it:

   ```tsx
   const document = (agent.state as { document?: string }).document ?? "";
   ```

To check it, ask the agent to write a short poem. Your component renders the
poem each time the agent updates `document` in its state.

To render the state inside the chat instead, pass a `children` function to
the chat's `messageView` slot and add your UI next to the messages. For
example, to list the searches an agent keeps in a `searches` key:

```tsx
<CopilotChat
  agentId="sample_agent"
  messageView={{
    children: ({ messageElements, interruptElement }) => (
      <div>
        {messageElements}
        {state.searches?.map((search, index) => (
          <div key={index}>{search.done ? "✅" : "❌"} {search.query}</div>
        ))}
        {interruptElement}
      </div>
    ),
  }}
/>
```

Here `state` is `agent.state` from `useAgent`.

<Callout type="info">
  **Free course:** See this pattern built end-to-end in [Build Interactive Agents with Generative UI](https://www.deeplearning.ai/short-courses/build-interactive-agents-with-generative-ui/). This free DeepLearning.AI short course is taught by CopilotKit's CEO. It covers the full Generative UI spectrum (Controlled, Declarative, and Open-Ended).
</Callout>

<IntegrationGrid
  path="generative-ui/state-rendering"
  exclude={["agno", "agent-spec"]}
/>
