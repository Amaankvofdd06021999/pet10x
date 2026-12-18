"use client"

import { Bell } from "lucide-react"

/** The round bell at the top right of a landing screen, with its count. */
export function BellButton({ unread, onClick }: { unread: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-muted"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
    >
      <Bell className="h-5 w-5 text-foreground" />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-caption font-semibold text-destructive-foreground">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </button>
  )
}
