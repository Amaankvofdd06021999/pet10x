"use client"

import { ChoiceChip } from "@/components/ui/choice-chip"
import { useEffect, useState } from "react"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { toast } from "sonner"
import {
  markAllNotificationsRead,
  markNotificationRead,
  refreshNotifications,
  useNotifications,
  type NotificationCategory,
} from "@/lib/data"
import { useAuth } from "@/lib/auth-context"
import { resolveActionTarget } from "@/lib/navigation"
import { personaForTarget, surfaceForPersona } from "@/lib/navigation-persona"
import { PERSONA_LABEL, type Persona } from "@/lib/rbac"
import { AlertTriangle, ChevronRight, BellOff, CheckCheck } from "lucide-react"
import { NotificationRow } from "@/components/notifications/notification-row"

type AlertTab = "all" | "care" | "compliance" | "incidents" | "building" | "assistant"

/**
 * Every tab this screen knows about, in display order.
 *
 * Which of them RENDER is decided per viewer, from the categories actually
 * present in their own notifications — see `TABS` below. The fixed list was
 * shown to everyone, so a pet owner was offered Compliance, Incidents and
 * Building (manager concerns), and a manager was offered Care and Assistant
 * (owner concerns, and managers have no pets). Both were dead ends.
 *
 * Deriving it beats a role→tab map because it cannot drift: add a notification
 * kind, or start sending an existing one to a new audience, and the tab
 * appears for exactly the people who receive it.
 */
const ALL_TABS: { id: AlertTab; label: string; category: NotificationCategory }[] = [
  { id: "care", label: "Care", category: "care" },
  { id: "compliance", label: "Compliance", category: "compliance" },
  { id: "incidents", label: "Incidents", category: "incident" },
  { id: "building", label: "Building", category: "building" },
  { id: "assistant", label: "Assistant", category: "assistant" },
]

export function AlertsScreen({
  onNavigate,
  onBack,
  onSwitchAndOpen,
}: {
  /** `id` is the second half of a `screen:id` action target — a pet id, or a
      care kind for the tracker. `tab` is that half instead for a tab-bearing
      screen (`my-vets:bills`). Matches `handleNavigate` in app/app/page.tsx. */
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
  /** Returns to the tab the viewer came from — managers have no "home". */
  onBack?: () => void
  /** Switches to `persona` and opens `target` once its surface is showing
      (`switchAndOpen` in app/app/page.tsx). */
  onSwitchAndOpen?: (persona: Persona, target: string) => void
}) {
  const [activeTab, setActiveTab] = useState<AlertTab>("all")
  const { data: alerts, error: loadError, isLoading } = useNotifications()
  // Opening the inbox is when it must be current — there is no realtime feed.
  useEffect(() => {
    void refreshNotifications()
  }, [])
  const { activePersona, viewAs, personas } = useAuth()

  /* Which half of the router will be rendering when we navigate. The same
     function `app/app/page.tsx` picks its surface with, because a target this
     screen offers and that router will not render is a blank screen — the
     failure the toast was at least honest about. */
  const surface = surfaceForPersona(viewAs)

  // Only the categories this viewer actually receives, plus All.
  const present = new Set(alerts.map((a) => a.category))
  const TABS: { id: AlertTab; label: string }[] = [
    { id: "all", label: "All" },
    ...ALL_TABS.filter((t) => present.has(t.category)).map((t) => ({ id: t.id, label: t.label })),
  ]

  // A tab can vanish as notifications are read or arrive; don't strand the
  // view filtering on something that is no longer offered.
  const effectiveTab = TABS.some((t) => t.id === activeTab) ? activeTab : "all"

  const filteredAlerts =
    effectiveTab === "all"
      ? alerts
      : alerts.filter((a) =>
          effectiveTab === "incidents" ? a.category === "incident" : a.category === effectiveTab
        )

  const unreadCount = alerts.filter((a) => !a.read).length

  // Managers receive incidents; they don't file them against their own
  // building. The CTA is for residents and, for anyone else, a dead end.
  const canReportIncident = activePersona !== "building-manager" && activePersona !== "strata-manager"

  /* Opening a notification is reading it. The dot clears at once; the store
     writes `read_at` behind it and puts the dot back if the write is refused,
     so the toast is the only trace of a failure, never a silent lie. */
  const open = (id: string) => {
    void markNotificationRead(id).then(({ error }) => {
      if (error) toast.error(error)
    })
  }

  const markAll = () => {
    void markAllNotificationsRead().then(({ error }) => {
      if (error) toast.error(error)
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Alerts"
        largeTitle={false}
        leftAction={<NavBackButton onClick={() => (onBack ? onBack() : onNavigate?.("home"))} />}
        /* Two right actions stood here before and neither did anything: a "+"
           that duplicated the "Report an Incident" card below, and a "Filter"
           button that toasted "coming soon". The tab row underneath already
           filters. What is here now writes, and only exists while there is
           something unread for it to write. */
        rightAction={
          unreadCount > 0 ? (
            <button
              onClick={markAll}
              aria-label="Mark all read"
              title="Mark all read"
              className="-mr-2 flex h-11 items-center gap-2 rounded-full px-3 text-meta font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <CheckCheck className="h-5 w-5" /> <span className="hidden sm:inline">Mark all read</span>
            </button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="sticky top-16 z-30 bg-background px-4 pb-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {TABS.map((tab) => (
            <ChoiceChip
              selected={effectiveTab === tab.id}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.id === "all" && unreadCount > 0 && (
                <span className={`ml-1 ${effectiveTab === tab.id ? "opacity-80" : ""}`}>
                  ({unreadCount})
                </span>
              )}
            </ChoiceChip>
          ))}
        </div>
      </div>

      <main className="ios-scroll flex-1 px-4 pb-24">
        {/* Alert List. Focusable (not tabbable) so focus has somewhere to
            land when the last row is snoozed or deleted. */}
        <div data-notification-list="" tabIndex={-1} className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card outline-none empty:hidden">
          {/* A failed load is said as one, with a way to try again — never
              as "You're all caught up", which is a claim about the inbox. */}
          {loadError && (
            <div className="p-4">
              <p className="text-meta text-foreground">{loadError}</p>
              <button
                onClick={() => void refreshNotifications()}
                className="mt-1 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          )}
          {filteredAlerts.length === 0 && !loadError && !isLoading && (
            <div className="p-8 text-center">
              <BellOff className="mx-auto h-7 w-7 text-foreground" />
              <h3 className="mt-3 text-title text-foreground">You&apos;re all caught up</h3>
              <p className="mx-auto mt-1 max-w-[20rem] text-meta text-muted-foreground">
                No notifications right now. Reminders, compliance updates and building alerts will appear here.
              </p>
            </div>
          )}
          {filteredAlerts.map((alert) => {
            /* Phase 6 relies on the target, not the label, deciding whether
               there is a button: its rule-publish notification deliberately
               writes a target and NO label. See NotificationRow. */
            const route = resolveActionTarget(alert.actionTarget, surface)
            /* A target only the OTHER persona renders (XC-5): someone who is
               both a manager and a resident gets "Switch to Pet owner" rather
               than no button, as long as that persona was granted to them.
               With no `route`, the worn persona cannot render it, so any
               persona named here is the other one. */
            const target = alert.actionTarget
            const other = !route && target && onSwitchAndOpen ? personaForTarget(target, personas, viewAs) : null
            /* Snooze and Delete live on the row itself (swipe, hover or Tab),
               and take it out of this list through the shared store. */
            const action = route
              ? () => {
                  open(alert.id)
                  onNavigate?.(route.screen, route.id, undefined, route.tab)
                }
              : other && target
                ? () => {
                    open(alert.id)
                    onSwitchAndOpen?.(other, target)
                  }
                : undefined
            return (
              <NotificationRow
                key={alert.id}
                className=""
                notification={alert}
                /* Tapping the row does what its button does. It used to only
                   mark it read, so the obvious tap went nowhere. A row with
                   nowhere to go is still read by opening it. */
                onOpen={action ?? (() => open(alert.id))}
                actionLabel={other ? `Switch to ${PERSONA_LABEL[other]}` : undefined}
                onAction={action}
              />
            )
          })}
        </div>
        {/* Report CTA — residents only, and below the inbox: it sat above
            it, so the screen led with something other than your alerts.
            The report flow has existed and worked the whole time this card said
            it was "coming soon": Home's quick action and its nav-bar button
            both already went there. */}
        {canReportIncident && (
        <button onClick={() => onNavigate?.("report")} className="mt-4 flex w-full items-center gap-3 rounded-lg card-interactive p-4 text-left">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-destructive" />
          <div className="flex-1 text-left">
            <p className="text-body font-semibold text-foreground">Report an Incident</p>
            <p className="text-meta text-muted-foreground">File a pet-related complaint or report</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
        )}

      </main>
    </div>
  )
}
