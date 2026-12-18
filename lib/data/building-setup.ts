/**
 * The "Get your building ready" checklist (BM-8), as pure decisions.
 *
 * A new manager used to land on a dashboard of zeros with the building code
 * buried in Settings. The four jobs below are what makes a building usable for
 * its residents; each row is done from data the app already has, and each
 * names the Settings sheet that does the job. The targets use tabs
 * `lib/app-route.ts` accepts for `settings`, so a row opens the same place
 * from a link as from a tap.
 */
import { readFineSchedule } from "./fine-schedule"
import { readRequirements } from "./building-rules"

export type SetupKey = "bylaws" | "fines" | "rules" | "staff"

export interface SetupInputs {
  bylawsPublished: boolean
  fineScheduleSet: boolean
  houseRulesCount: number
  /** Managers other than the viewer. */
  staffCount: number
}

export interface SetupRow {
  key: SetupKey
  label: string
  done: boolean
  /** Nice to have, not needed: a manager working alone has no co-manager to add. */
  optional: boolean
  target: { screen: "settings"; tab: SetupKey }
}

export function setupChecklist(b: SetupInputs): SetupRow[] {
  return [
    { key: "bylaws", label: "Publish your pet bylaws", done: b.bylawsPublished },
    { key: "fines", label: "Set the fine schedule", done: b.fineScheduleSet },
    { key: "rules", label: "Publish a house rule", done: b.houseRulesCount > 0 },
    { key: "staff", label: "Add a co-manager or staff member", done: b.staffCount > 0, optional: true },
  ].map((r) => ({
    ...r,
    key: r.key as SetupKey,
    optional: r.optional ?? false,
    target: { screen: "settings" as const, tab: r.key as SetupKey },
  }))
}

/**
 * Bylaws are "published" once `pet_rules` holds at least one requirement a
 * machine checks — the same reading residents get (`readRequirements`) — or
 * non-empty `notes`, the bylaw text a building may publish as prose. A
 * building that has only toggled things off has published nothing.
 */
export function bylawsPublished(petRules: unknown): boolean {
  const notes = (petRules as { notes?: unknown } | null)?.notes
  return readRequirements(petRules).length > 0 || (typeof notes === "string" && notes.trim() !== "")
}

/** What the staff head count is doing: still asking, failed, or an answer. */
export type StaffCount = "loading" | "error" | number

/**
 * The rows to show. A failed or pending staff count must not hide the card:
 * while loading the staff row is held back; after a failure it says so and is
 * not done, so the code and the other three rows are still there.
 */
export function setupRows(b: Omit<SetupInputs, "staffCount">, staff: StaffCount): SetupRow[] {
  const rows = setupChecklist({ ...b, staffCount: typeof staff === "number" ? staff : 0 })
  if (staff === "loading") return rows.filter((r) => r.key !== "staff")
  if (staff === "error") return rows.map((r) => (r.key === "staff" ? { ...r, label: "Couldn't check staff", done: false } : r))
  return rows
}

/** Set once either fine has a price; `readFineSchedule` is the rule the database charges by. */
export function fineScheduleSet(petRules: unknown): boolean {
  const s = readFineSchedule(petRules)
  return s.fine_1 !== null || s.fine_2 !== null
}

/** localStorage key for "I have hidden this building's checklist". */
export function setupHiddenKey(buildingId: string): string {
  return `pet10x.setup-hidden.${buildingId}`
}

/** Every step a building needs is done; the optional staff step does not count. */
export function requiredSetupDone(rows: SetupRow[]): boolean {
  return rows.every((r) => r.done || r.optional)
}

/**
 * The checklist can be hidden at any time. It used to wait until every row was
 * done, staff included, so a manager working alone carried it above their work
 * for good. Hidden, the code is still in Settings and the steps still work.
 */
export function canHideSetup(): boolean {
  return true
}

/**
 * Once residents have joined, the code has done its first job, so the card
 * shrinks to a one-line chip with the code and Copy. Unknown (null, still
 * loading) keeps the full card rather than flashing the chip.
 */
export function setupCompact(residentCount: number | null): boolean {
  return residentCount !== null && residentCount > 0
}
