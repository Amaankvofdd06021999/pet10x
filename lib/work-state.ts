/**
 * One vocabulary for where a piece of work stands, so the same thing has the
 * same word and colour on every screen. Screens map their own statuses
 * (incident "submitted", case stage "open", a booking "requested") onto one of
 * these and render a Badge with the variant below.
 */
export const WORK_STATES = ["needs-review", "in-progress", "done", "at-risk", "idle"] as const

export type WorkState = (typeof WORK_STATES)[number]

export const WORK_STATE_VARIANT: Record<WorkState, "warning" | "info" | "success" | "danger" | "idle"> = {
  "needs-review": "warning",
  "in-progress": "info",
  done: "success",
  "at-risk": "danger",
  idle: "idle",
}

export const WORK_STATE_LABEL: Record<WorkState, string> = {
  "needs-review": "Needs review",
  "in-progress": "In progress",
  done: "Done",
  "at-risk": "At risk",
  idle: "Not started",
}
