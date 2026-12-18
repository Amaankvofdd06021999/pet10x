/**
 * The manager's statuses in the shared work-state vocabulary.
 *
 * A new report and a new case are the same kind of thing to a manager — it
 * needs looking at — so they get the same word and colour, wherever they show.
 * Each screen keeps its own label ("New", "First fine"); only the badge colour
 * comes from here, through `WORK_STATE_VARIANT`.
 *
 * Keyed on the database enums, not on `string`: a status added by a migration
 * is a compile error here until somebody decides where it belongs, rather
 * than a badge that silently loses its colour. The dashboard once labelled
 * every case "Investigation" for weeks for want of exactly that check.
 */
import type { WorkState } from "@/lib/work-state"
import type { Database } from "@/lib/supabase/database.types"

type IncidentStatus = Database["public"]["Enums"]["incident_status"]
type CaseStage = Database["public"]["Enums"]["violation_stage_v2"]

const INCIDENT_STATE: Record<IncidentStatus, WorkState> = {
  submitted: "needs-review",
  triaged: "in-progress",
  investigating: "in-progress",
  // Escalated: the report's work is done; the case it became carries on.
  linked_to_violation: "done",
  resolved: "done",
  dismissed: "idle",
}

const CASE_STAGE_STATE: Record<CaseStage, WorkState> = {
  open: "needs-review",
  warning: "in-progress",
  fine_1: "at-risk",
  fine_2: "at-risk",
  resolved: "done",
  dismissed: "idle",
}

export function incidentState(status: IncidentStatus): WorkState {
  return INCIDENT_STATE[status] ?? "idle"
}

export function caseStageState(stage: CaseStage): WorkState {
  return CASE_STAGE_STATE[stage] ?? "idle"
}
