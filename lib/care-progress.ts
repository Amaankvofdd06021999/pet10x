/**
 * How far along each daily goal is, by one rule that Home's tiles and the
 * tracker both read.
 *
 * They used to disagree. Home added up everything logged of a type; the
 * tracker only counted logs whose label exactly matched a goal's name, so
 * "Kibble 120 g" moved Home's tile and left the tracker's "Breakfast" goal at
 * zero.
 *
 * The rule:
 *   - an entry counts toward a goal of its own type, never another type's
 *   - a type with one goal takes every entry of that type
 *   - a type with several named goals gives each entry to the goal whose name
 *     matches its label (ignoring case and outer spaces); an entry that
 *     matches none goes to the type's first goal
 *
 * So every logged amount lands on exactly one goal, and the goals of a type
 * always add up to what was logged of it.
 */

export type ProgressEntry = { type: string; label: string; amount: number }
export type ProgressGoal = { type: string; name: string; target: number }
export type GoalProgress = { type: string; name: string; done: number; target: number }

const norm = (s: string) => s.trim().toLowerCase()

export function goalProgress(entries: ProgressEntry[], goals: ProgressGoal[]): GoalProgress[] {
  const out: GoalProgress[] = goals.map((g) => ({ type: g.type, name: g.name, done: 0, target: g.target }))

  for (const e of entries) {
    const ofType = out.filter((g) => g.type === e.type)
    if (ofType.length === 0) continue
    const goal = ofType.find((g) => norm(g.name) === norm(e.label)) ?? ofType[0]
    goal.done += e.amount
  }

  // Float sums of 0.1-cup steps read as 0.30000000000000004 otherwise.
  for (const g of out) g.done = +g.done.toFixed(2)
  return out
}
