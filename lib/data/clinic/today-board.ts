import type { Appointment } from "./schedule"
import { todayISO } from "./time"

/**
 * Who reception should expect next: today's booked appointments that have not
 * checked in yet, earliest first. Someone running late stays at the top, so
 * the desk can still check them in when they walk through the door.
 */
export function arrivingNext(
  appointments: Appointment[],
  now: Date,
  max = 5,
  tz = "America/Vancouver",
): Appointment[] {
  const today = todayISO(now, tz)
  return appointments
    .filter((a) => a.status === "booked" && todayISO(new Date(a.startsAt), tz) === today)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .slice(0, max)
}

/**
 * A count for a navigation badge. A count that has not loaded, failed, or is
 * zero shows no badge at all: never "0", never "NaN".
 */
export function badgeCount(n: number | null | undefined): number | undefined {
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0) return undefined
  return Math.floor(n)
}
