import { describe, expect, it } from "vitest"
import { Constants } from "@/lib/supabase/database.types"
import { WORK_STATES } from "@/lib/work-state"
import { caseStageState, incidentState } from "./status-map"

/** One word and colour per status, whichever screen shows it. */
describe("status map", () => {
  it("maps every incident status the database knows to a work state", () => {
    for (const s of Constants.public.Enums.incident_status) {
      expect(WORK_STATES).toContain(incidentState(s))
    }
  })

  it("maps every case stage the database knows to a work state", () => {
    for (const s of Constants.public.Enums.violation_stage_v2) {
      expect(WORK_STATES).toContain(caseStageState(s))
    }
  })

  it("a new report and a new case both need review", () => {
    expect(incidentState("submitted")).toBe("needs-review")
    expect(caseStageState("open")).toBe("needs-review")
  })

  it("work under way, fines and closed work read the same everywhere", () => {
    expect(incidentState("investigating")).toBe("in-progress")
    expect(incidentState("resolved")).toBe("done")
    expect(caseStageState("warning")).toBe("in-progress")
    expect(caseStageState("fine_2")).toBe("at-risk")
    expect(caseStageState("resolved")).toBe("done")
  })
})
