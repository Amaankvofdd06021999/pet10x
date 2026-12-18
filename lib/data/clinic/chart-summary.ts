/**
 * What a chart opens on: the four things a clinician looks for first, read
 * from what the chart already loads. Allergies sit in the header above it.
 */
export const VACCINE_DUE_WINDOW_DAYS = 30

const OPEN = new Set(["requested", "booked", "arrived", "in_progress", "ready"])

export interface ChartSummary {
  lastVisit: { on: string; reason: string | null } | null
  vaccinesDue: Array<{ name: string; expiresOn: string }>
  nextAppointment: { startsAt: string; typeName: string } | null
}

export function chartSummary({
  now,
  visits,
  vaccines,
  appointments,
}: {
  now: Date
  visits: Array<{ visitedOn: string; reason: string | null }>
  vaccines: Array<{ name: string; expiresOn: string | null; givenOn?: string }>
  appointments: Array<{ startsAt: string; status: string; typeName: string }>
}): ChartSummary {
  const latest = [...visits].sort((a, b) => b.visitedOn.localeCompare(a.visitedOn))[0]

  // A booster replaces the dose before it, so only the newest of each counts.
  const newest = new Map<string, { name: string; expiresOn: string | null; givenOn?: string }>()
  for (const v of vaccines) {
    const key = v.name.trim().toLowerCase()
    const held = newest.get(key)
    if (!held || (v.givenOn ?? "") > (held.givenOn ?? "")) newest.set(key, v)
  }
  const horizon = new Date(now.getTime() + VACCINE_DUE_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10)
  const vaccinesDue = [...newest.values()]
    .filter((v): v is { name: string; expiresOn: string } => v.expiresOn !== null && v.expiresOn <= horizon)
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))
    .map((v) => ({ name: v.name, expiresOn: v.expiresOn }))

  const next = appointments
    .filter((a) => OPEN.has(a.status) && Date.parse(a.startsAt) >= now.getTime())
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0]

  return {
    lastVisit: latest ? { on: latest.visitedOn, reason: latest.reason } : null,
    vaccinesDue,
    nextAppointment: next ? { startsAt: next.startsAt, typeName: next.typeName } : null,
  }
}
