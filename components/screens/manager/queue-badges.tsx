"use client"

import type { ReactNode } from "react"
import { navBadges } from "@/lib/data/manager-queue"
import { useManagerQueueCounts } from "@/lib/data/manager-queue-live"

/**
 * The counts on a manager's Approvals, Residents and Violations tabs. Mounted
 * by whichever menu is on screen (the tab bar on a phone, the sidebar from
 * `md` up), so the queues are read once, not by both.
 */
export function ManagerQueueBadges({ children }: { children: (badges: Record<string, number>) => ReactNode }) {
  const counts = useManagerQueueCounts()
  return <>{children(navBadges(counts))}</>
}
