// Doc: human-in-the-loop/useInterrupt (and HITL overview) scheduling.ts, verbatim below the imports.
// ADDED: the imports (the page shows the file without them).
import { tool } from "ai";
import type { AGUIRun } from "@ag-ui/cloudflare-agents";
import { z } from "zod";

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
