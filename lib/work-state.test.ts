import { describe, expect, it } from "vitest"
import { WORK_STATES, WORK_STATE_LABEL, WORK_STATE_VARIANT } from "./work-state"

/** One vocabulary for "where is this piece of work", used on every screen. */
describe("work state", () => {
  it("every state has a badge variant and a label", () => {
    for (const s of WORK_STATES) {
      expect(WORK_STATE_VARIANT[s]).toBeTruthy()
      expect(WORK_STATE_LABEL[s]).toBeTruthy()
    }
  })

  it("waiting work is amber and risk is red", () => {
    expect(WORK_STATE_VARIANT["needs-review"]).toBe("warning")
    expect(WORK_STATE_VARIANT["at-risk"]).toBe("danger")
    expect(WORK_STATE_LABEL["needs-review"]).toBe("Needs review")
  })
})
