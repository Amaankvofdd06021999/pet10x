/**
 * The arithmetic behind the calendar's two views: which quarter hour a tap on
 * the day grid means, and where the Now line falls in the agenda.
 */

/** Tap-to-book snaps to the quarter hour. */
export const SLOT_STEP_MIN = 15

/**
 * The slot under a tap on a clinician's column, as minutes since midnight:
 * the quarter hour the tap falls in, kept inside the day so the slot always
 * fits before the grid ends.
 */
export function slotAt(
  offsetPx: number,
  pxPerMin: number,
  dayStartMin: number,
  dayEndMin: number,
  step = SLOT_STEP_MIN,
): number {
  const raw = dayStartMin + Math.max(0, offsetPx) / pxPerMin
  const snapped = Math.floor(raw / step) * step
  return Math.min(snapped, dayEndMin - step)
}

/** Minutes since midnight as "HH:MM", the value a time input takes. */
export function clockLabel(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

export function sortByStart<T extends { startsAt: string }>(appts: T[]): T[] {
  return [...appts].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
}

/**
 * Where the Now line goes in a day sorted by start: before the first visit
 * that has not started yet, or after the last one once they all have.
 */
export function nowLineIndex(sorted: { startsAt: string }[], now: Date): number {
  const i = sorted.findIndex((a) => new Date(a.startsAt).getTime() > now.getTime())
  return i === -1 ? sorted.length : i
}
