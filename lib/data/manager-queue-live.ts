"use client"

/**
 * `useManagerQueueCounts`: the counts behind the manager's "Needs you" list and
 * nav badges, read with the same hooks the Approvals, Residents and Violations
 * screens use, scoped to the active building the same way, so a badge and the
 * list it opens always agree.
 *
 * Nothing polls. A screen that decides something calls
 * `notifyManagerQueueChanged()`, and every mounted counter reloads.
 */
import { useEffect, useRef } from "react"
import { useBuildingResidents, useDocumentsReview, useViolations } from "@/lib/data"
import { useRegistrationsLive } from "./manager-queues"
import { useOpenAccommodations } from "./accommodations-live"
import { useOpenIncidents } from "./incidents"
import { useBuildingScope } from "./use-building-scope"
import { queueCounts, type QueueCounts } from "./manager-queue"

const CHANGED = "pet10x:manager-queue-changed"

/** Tell every counter on screen that a queue just moved. */
export function notifyManagerQueueChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGED))
}

export function useManagerQueueCounts(): QueueCounts {
  const { scopeQuery } = useBuildingScope()
  const registrations = scopeQuery(useRegistrationsLive())
  const documents = scopeQuery(useDocumentsReview())
  const accommodations = scopeQuery(useOpenAccommodations())
  const incidents = scopeQuery(useOpenIncidents())
  const residents = scopeQuery(useBuildingResidents())
  const violations = scopeQuery(useViolations())

  // The latest refetches, read when the event fires; the listener itself is
  // added once.
  const refetches = useRef<(() => unknown)[]>([])
  useEffect(() => {
    refetches.current = [
      registrations.refetch,
      documents.refetch,
      accommodations.refetch,
      incidents.refetch,
      residents.refetch,
      violations.refetch,
    ]
  })
  useEffect(() => {
    const reload = () => refetches.current.forEach((r) => void r())
    window.addEventListener(CHANGED, reload)
    return () => window.removeEventListener(CHANGED, reload)
  }, [])

  return queueCounts({ registrations, documents, accommodations, incidents, residents, violations })
}
