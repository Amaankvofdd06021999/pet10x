"use client"

import { useEffect, useState } from "react"
import { updatedAgoLabel } from "@/lib/data/clinic/refresh"

/**
 * "Updated 10s ago" beside a board that refreshes itself, so a screen that
 * has stopped refreshing (a lost connection) says so instead of looking current.
 */
export function UpdatedAgo({ at, className }: { at: number | null; className?: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(timer)
  }, [])
  const label = updatedAgoLabel(at, Math.max(now, at ?? 0))
  if (!label) return null
  return (
    <p className={className ?? "text-caption tabular-nums text-muted-foreground"} aria-live="off">
      {label}
    </p>
  )
}
