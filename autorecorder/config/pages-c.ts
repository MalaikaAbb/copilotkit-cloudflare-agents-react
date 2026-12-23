/**
 * Group C pages (shared state, HITL, WebMCP, sub-agents) of docs.copilotkit.ai/cloudflare-agents.
 * Page agents: Durable Object classes in backend-c/ (Worker on 8663, served at /agents/<class in
 * kebab case>), registered in frontend/harness/agents-c.ts.
 */
export const PAGES_C = [
  {
    id: 'shared-state', name: 'Shared State - read and write', videoName: 'SharedState',
    docPath: 'shared-state', route: 'shared-state-read-write',
    ideFile: 'backend-c/src/shared-state.ts', startLine: 1, endLine: 56,
    extraTabs: [{ filePath: 'frontend/app/shared-state-read-write/page.tsx', startLine: 40, endLine: 84 }],
    prompt: 'Remember that I love hiking. Also, what is my name?',
    waitAfterPromptMs: 20000, // recorder: the text reply lands before set_notes fills the scratch pad, so a shorter wait ends the take mid-run
  },
  {
    id: 'rendering-in-app', name: 'Shared State - Render agent state in your app', videoName: 'RenderAgentState',
    docPath: 'shared-state/rendering-in-app', route: 'shared-state/rendering-in-app/harness', // harness copy with agent="assistant" (the doc's provider names no agent)
    ideFile: 'frontend/components/Canvas.tsx', startLine: 20, endLine: 54,
    extraTabs: [
      { filePath: 'frontend/app/shared-state/rendering-in-app/page.tsx', startLine: 1, endLine: 17 },
      { filePath: 'frontend/app/shared-state/rendering-in-app/harness/page.tsx', startLine: 1, endLine: 16 },
    ],
    prompt: 'Hi! What can you see?',
  },
  {
    id: 'state-streaming', name: 'Shared State - State Streaming', videoName: 'StateStreaming',
    docPath: 'shared-state/streaming', route: 'shared-state-streaming',
    ideFile: 'backend-c/src/state-streaming.ts', startLine: 1, endLine: 60,
    extraTabs: [{ filePath: 'frontend/app/shared-state-streaming/page.tsx', startLine: 25, endLine: 43 }],
    prompt: 'Write a short poem about autumn leaves.',
    timeouts: { replyStartMs: 180000, replyStreamMs: 180000 },
  },
  {
    id: 'agent-readonly', name: 'Shared State - Agent Read-Only Context', videoName: 'AgentReadOnly',
    docPath: 'shared-state/agent-readonly', route: 'readonly-state-agent-context',
    ideFile: 'frontend/app/readonly-state-agent-context/page.tsx', startLine: 1, endLine: 74,
    extraTabs: [
      { filePath: 'backend-c/src/showcase-agent-base.ts', startLine: 50, endLine: 66 },
      { filePath: 'backend-c/src/readonly-context.ts', startLine: 1, endLine: 10 },
    ],
    prompt: 'What do you know about me from my context?',
  },
  {
    id: 'human-in-the-loop', name: 'Human in the Loop - useHumanInTheLoop', videoName: 'HumanInTheLoop',
    docPath: 'human-in-the-loop', route: 'hitl-in-chat',
    ideFile: 'frontend/app/hitl-in-chat/page.tsx', startLine: 1, endLine: 78,
    extraTabs: [
      { filePath: 'backend-c/src/scheduling.ts', startLine: 1, endLine: 35 },
      { filePath: 'backend-c/src/hitl-in-chat.ts', startLine: 1, endLine: 10 },
    ],
    prompt: 'Please book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'use-interrupt', name: 'Human in the Loop - Pausing the Agent for Input', videoName: 'UseInterrupt',
    docPath: 'human-in-the-loop/useInterrupt', route: 'gen-ui-interrupt',
    ideFile: 'backend-c/src/interrupt.ts', startLine: 1, endLine: 25,
    extraTabs: [
      { filePath: 'backend-c/src/scheduling.ts', startLine: 1, endLine: 35 },
      { filePath: 'backend-c/src/showcase-agent-base.ts', startLine: 50, endLine: 66 },
      { filePath: 'frontend/app/gen-ui-interrupt/page.tsx', startLine: 1, endLine: 129 },
    ],
    prompt: 'Book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'headless-interrupts', name: 'Human in the Loop - Headless Interrupts', videoName: 'HeadlessInterrupts',
    docPath: 'human-in-the-loop/headless', route: 'interrupt-headless',
    ideFile: 'frontend/app/interrupt-headless/page.tsx', startLine: 1, endLine: 130,
    extraTabs: [{ filePath: 'backend-c/src/showcase-agent-base.ts', startLine: 50, endLine: 66 }],
    prompt: 'Book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'governed-actions', name: 'Human in the Loop - Governed Actions', videoName: 'GovernedActions',
    docPath: 'human-in-the-loop/governed-actions', route: 'human-in-the-loop/governed-actions',
    ideFile: 'frontend/app/human-in-the-loop/governed-actions/governed.tsx', startLine: 20, endLine: 60,
    prompt: 'Send an email to bob@example.com saying the invoice is paid. Ask for approval first with approve_governed_action (verdict require_approval).',
  },
  {
    id: 'webmcp', name: 'Browser Agents - WebMCP', videoName: 'WebMCP',
    docPath: 'webmcp', route: 'webmcp',
    ideFile: 'frontend/app/webmcp/OrderSearch.tsx', startLine: 1, endLine: 31,
    prompt: 'Which of my orders are shipped?',
  },
  {
    id: 'subagents', name: 'Multi-Agent - Sub-Agents', videoName: 'SubAgents',
    docPath: 'multi-agent/subagents', route: 'subagents',
    ideFile: 'backend-c/src/subagent-tools.ts', startLine: 1, endLine: 124,
    extraTabs: [
      { filePath: 'backend-c/src/prompts.ts', startLine: 198, endLine: 205 },
      { filePath: 'backend-c/src/subagents.ts', startLine: 1, endLine: 22 },
      { filePath: 'frontend/app/subagents/delegation-log.tsx', startLine: 62, endLine: 176 },
    ],
    prompt: 'Write a short blog post about why cats are great.',
    timeouts: { replyStartMs: 180000, replyStreamMs: 180000 },
  },
];
